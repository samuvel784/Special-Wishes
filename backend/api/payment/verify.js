import { supabase } from "../../services/supabaseClient.js";

export default async function handler(req, res) {
  // ==============================
  // CORS - SIMPLE AND WORKING
  // ==============================
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ 
      success: false, 
      message: "Method Not Allowed" 
    });
  }

  try {
    // Parse body
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body || {};
    const { orderId, userId } = body;

    console.log("📋 Verification request received");
    console.log("Order ID:", orderId);
    console.log("User ID:", userId);

    // Validate inputs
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

    // Check environment variables
    if (!process.env.CASHFREE_APP_ID || !process.env.CASHFREE_SECRET_KEY) {
      console.error("❌ Missing Cashfree credentials");
      return res.status(500).json({
        success: false,
        message: "Server configuration error - Cashfree credentials missing",
      });
    }

    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error("❌ Missing Supabase credentials");
      return res.status(500).json({
        success: false,
        message: "Server configuration error - Supabase credentials missing",
      });
    }

    // Verify payment with Cashfree
    console.log("🔍 Verifying with Cashfree...");
    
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

    if (!cashfreeResponse.ok) {
      const errorData = await cashfreeResponse.text();
      console.error("❌ Cashfree error:", errorData);
      return res.status(400).json({
        success: false,
        message: "Failed to verify payment with Cashfree",
      });
    }

    const cashfreeData = await cashfreeResponse.json();
    console.log("✅ Cashfree status:", cashfreeData.order_status);

    // Check if paid
    if (cashfreeData.order_status !== "PAID") {
      return res.status(400).json({
        success: false,
        message: `Payment not completed. Status: ${cashfreeData.order_status}`,
      });
    }

    // Calculate tokens
    const amount = parseFloat(cashfreeData.order_amount);
    const tokensToAdd = amount === 1 ? 100 : amount === 2 ? 400 : Math.floor(amount * 100);
    
    console.log("💰 Tokens to add:", tokensToAdd);

    // Check if already processed
    const { data: existingPayment } = await supabase
      .from("payments")
      .select("payment_status")
      .eq("order_id", orderId)
      .maybeSingle();

    if (existingPayment?.payment_status === "success") {
      console.log("⚠️ Already processed");
      return res.status(200).json({
        success: true,
        message: "Tokens already added",
        tokensAdded: tokensToAdd,
        alreadyProcessed: true,
      });
    }

    // Add tokens
    console.log("💳 Adding tokens...");
    
    const { error: tokenError } = await supabase.rpc("add_tokens_after_payment", {
      p_user_id: userId,
      p_tokens: tokensToAdd,
      p_order_id: orderId,
    });

    if (tokenError) {
      console.error("❌ Token error:", tokenError);
      return res.status(500).json({
        success: false,
        message: `Failed to add tokens: ${tokenError.message}`,
        error: tokenError.code,
      });
    }

    console.log("✅ Tokens added!");

    // Create payment record
    await supabase.from("payments").upsert({
      user_id: userId,
      order_id: orderId,
      amount: amount,
      tokens_purchased: tokensToAdd,
      payment_status: "success",
      payment_gateway: "cashfree",
      verified_at: new Date().toISOString(),
    }, { onConflict: "order_id" });

    // Get new balance
    const { data: profile } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    console.log("🎉 Complete! New balance:", profile?.tokens);

    return res.status(200).json({
      success: true,
      message: "Payment verified and tokens added",
      tokensAdded: tokensToAdd,
      newBalance: profile?.tokens || null,
    });

  } catch (error) {
    console.error("💥 Error:", error);
    console.error("Stack:", error.stack);
    
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
      error: error.toString(),
    });
  }
}