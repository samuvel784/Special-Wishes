// backend/api/payment/verify.js
// FIXED VERSION - Adds tokens to user account after payment verification

import { supabase } from "../../services/supabaseClient.js";

export default async function handler(req, res) {

  // ==============================
  // CORS
  // ==============================
  res.setHeader(
    "Access-Control-Allow-Origin",
    "https://special-wishes-kohl.vercel.app"
  );
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method Not Allowed" });
  }

  try {

    // ==============================
    // SAFE BODY PARSE
    // ==============================
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : req.body || {};

    const { orderId, userId } = body;

    console.log("📋 Verification request received");
    console.log("Order ID:", orderId);
    console.log("User ID:", userId);

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "User ID is required",
      });
    }

    // ==============================
    // CALL CASHFREE TO VERIFY PAYMENT
    // ==============================
    console.log("🔍 Verifying payment with Cashfree...");
    
    const response = await fetch(
      `https://api.cashfree.com/pg/orders/${orderId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2023-08-01",
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("❌ Cashfree verify error:", data);
      return res.status(400).json({
        success: false,
        message: "Failed to verify payment with Cashfree",
      });
    }

    console.log("✅ Cashfree response received");
    console.log("Order Status:", data.order_status);
    console.log("Order Amount:", data.order_amount);

    // ==============================
    // CHECK IF PAYMENT IS SUCCESSFUL
    // ==============================
    if (data.order_status !== "PAID") {
      console.log("⚠️ Payment not completed. Status:", data.order_status);
      return res.status(400).json({
        success: false,
        message: `Payment not completed. Status: ${data.order_status}`,
      });
    }

    // ==============================
    // CALCULATE TOKENS BASED ON AMOUNT
    // ==============================
    const amount = parseFloat(data.order_amount);
    let tokensToAdd = 0;

    // Map amount to tokens (based on your plans)
    if (amount === 1) {
      tokensToAdd = 100;  // Starter Plan: ₹1 = 100 tokens
    } else if (amount === 2) {
      tokensToAdd = 400;  // Pro Plan: ₹2 = 400 tokens
    } else {
      // Fallback: 100 tokens per rupee
      tokensToAdd = Math.floor(amount * 100);
    }

    console.log("💰 Tokens to add:", tokensToAdd);

    // ==============================
    // CHECK IF PAYMENT ALREADY PROCESSED
    // ==============================
    const { data: existingPayment, error: checkError } = await supabase
      .from("payments")
      .select("id, payment_status")
      .eq("order_id", orderId)
      .single();

    if (checkError && checkError.code !== "PGRST116") {
      // PGRST116 = not found, which is OK
      console.error("❌ Error checking existing payment:", checkError);
      throw checkError;
    }

    if (existingPayment && existingPayment.payment_status === "success") {
      console.log("⚠️ Payment already processed!");
      return res.status(200).json({
        success: true,
        message: "Tokens already added for this payment",
        tokensAdded: tokensToAdd,
        alreadyProcessed: true,
      });
    }

    // ==============================
    // ADD TOKENS TO USER ACCOUNT
    // ==============================
    console.log("💳 Adding tokens to user account...");

    const { data: tokenResult, error: tokenError } = await supabase
      .rpc("add_tokens_after_payment", {
        p_user_id: userId,
        p_tokens: tokensToAdd,
        p_order_id: orderId,
      });

    if (tokenError) {
      console.error("❌ Error adding tokens:", tokenError);
      throw new Error(`Failed to add tokens: ${tokenError.message}`);
    }

    console.log("✅ Tokens added successfully!");

    // ==============================
    // CREATE PAYMENT RECORD
    // ==============================
    console.log("📝 Creating payment record...");

    const { error: paymentError } = await supabase
      .from("payments")
      .upsert({
        user_id: userId,
        order_id: orderId,
        amount: amount,
        tokens_purchased: tokensToAdd,
        payment_status: "success",
        payment_gateway: "cashfree",
        verified_at: new Date().toISOString(),
      }, {
        onConflict: "order_id",
        ignoreDuplicates: false,
      });

    if (paymentError) {
      console.error("❌ Error creating payment record:", paymentError);
      // Don't throw here - tokens are already added
      // Just log the error
    } else {
      console.log("✅ Payment record created!");
    }

    // ==============================
    // GET UPDATED USER PROFILE
    // ==============================
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    if (profileError) {
      console.error("⚠️ Error fetching profile:", profileError);
    }

    console.log("🎉 Payment verification complete!");
    console.log("New token balance:", profile?.tokens || "unknown");

    // ==============================
    // RETURN SUCCESS
    // ==============================
    return res.status(200).json({
      success: true,
      message: "Payment verified and tokens added successfully",
      tokensAdded: tokensToAdd,
      newBalance: profile?.tokens || null,
      amount: amount,
    });

  } catch (error) {

    console.error("💥 Verify Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Verification failed",
      error: error.toString(),
    });
  }
}