// backend/api/payment/verify.js
// ✅ CORRECTED VERSION - Adds tokens after payment verification

import { supabase } from "../../services/supabaseClient.js";

export default async function handler(req, res) {
  // ==============================
  // CORS HEADERS - FIXED
  // ==============================
  const allowedOrigins = [
    'https://special-wishes-kohl.vercel.app',
    'http://localhost:5173',
    'http://localhost:5000',
    'http://localhost:8080'
  ];

  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  } else {
    // Fallback to production domain
    res.setHeader('Access-Control-Allow-Origin', 'https://special-wishes-kohl.vercel.app');
  }

  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');

  // Handle preflight OPTIONS request
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ 
      success: false, 
      message: "Method Not Allowed" 
    });
  }

  try {
    // ==============================
    // PARSE REQUEST BODY
    // ==============================
    const body = typeof req.body === "string" 
      ? JSON.parse(req.body) 
      : req.body || {};

    const { orderId, userId } = body;

    console.log("📋 Verification request received");
    console.log("Order ID:", orderId);
    console.log("User ID:", userId);

    // Validate required fields
    if (!orderId || !userId) {
      return res.status(400).json({
        success: false,
        message: "Order ID and User ID are required",
      });
    }

    // ==============================
    // VERIFY PAYMENT WITH CASHFREE
    // ==============================
    console.log("🔍 Verifying payment with Cashfree...");

    const cashfreeResponse = await fetch(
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

    const cashfreeData = await cashfreeResponse.json();

    if (!cashfreeResponse.ok) {
      console.error("❌ Cashfree verification failed:", cashfreeData);
      return res.status(400).json({
        success: false,
        message: "Failed to verify payment with Cashfree",
      });
    }

    console.log("✅ Cashfree response received");
    console.log("Order Status:", cashfreeData.order_status);
    console.log("Order Amount:", cashfreeData.order_amount);

    // ==============================
    // CHECK PAYMENT STATUS
    // ==============================
    if (cashfreeData.order_status !== "PAID") {
      console.log("⚠️ Payment not completed. Status:", cashfreeData.order_status);
      return res.status(400).json({
        success: false,
        message: `Payment not completed. Status: ${cashfreeData.order_status}`,
      });
    }

    // ==============================
    // CALCULATE TOKENS
    // ==============================
    const amount = parseFloat(cashfreeData.order_amount);
    let tokensToAdd = calculateTokens(amount);

    console.log("💰 Tokens to add:", tokensToAdd);

    // ==============================
    // CHECK FOR DUPLICATE PAYMENT
    // ==============================
    console.log("🔍 Checking for existing payment...");

    const { data: existingPayment, error: checkError } = await supabase
      .from("payments")
      .select("id, payment_status")
      .eq("order_id", orderId)
      .maybeSingle();

    if (checkError) {
      console.error("❌ Error checking existing payment:", checkError);
      return res.status(500).json({
        success: false,
        message: `Database error: ${checkError.message}`,
      });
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
      return res.status(500).json({
        success: false,
        message: `Failed to add tokens: ${tokenError.message}`,
        error: tokenError.code,
      });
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
      });

    if (paymentError) {
      console.error("⚠️ Error creating payment record:", paymentError);
      // Don't fail here - tokens are already added
    } else {
      console.log("✅ Payment record created!");
    }

    // ==============================
    // GET UPDATED BALANCE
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

// ==============================
// FUNCTION TO CALCULATE TOKENS
// ==============================
function calculateTokens(amount) {
  if (amount === 1) {
    return 100;  // Starter Plan: ₹1 = 100 tokens
  } else if (amount === 2) {
    return 400;  // Pro Plan: ₹2 = 400 tokens
  } else {
    // Fallback: 100 tokens per rupee
    return Math.floor(amount * 100);
  }
}