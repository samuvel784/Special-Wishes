import express from "express";
import axios from "axios";
import { createClient } from "@supabase/supabase-js";

const router = express.Router();

// ================================
// SUPABASE ADMIN CLIENT
// ================================
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ================================
// CASHFREE ENVIRONMENT
// ================================
const isProduction = process.env.CASHFREE_ENV === "PRODUCTION";

const BASE_URL = isProduction
  ? "https://api.cashfree.com/pg"
  : "https://sandbox.cashfree.com/pg";

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:8080";

// Token costs per greeting
const TOKEN_COST_PER_GREETING = 100;

// Plan configurations
const PLANS = {
  5: { tokens: 100, name: "Starter Plan" },
  20: { tokens: 400, name: "Pro Plan" }
};

// =====================================================
// 1️⃣ CREATE ORDER
// =====================================================
router.post("/create-order", async (req, res) => {
  try {
    const { userId, amount, email, phone, tokens } = req.body;

    if (!userId || !amount) {
      return res.status(400).json({
        success: false,
        message: "userId and amount required",
      });
    }

    // Strict plan validation
    const planAmount = Number(amount);
    if (!PLANS[planAmount]) {
      return res.status(400).json({
        success: false,
        message: `Invalid plan amount. Available: ₹5 or ₹20`,
      });
    }

    // Verify tokens match plan
    const expectedTokens = PLANS[planAmount].tokens;
    if (Number(tokens) !== expectedTokens) {
      return res.status(400).json({
        success: false,
        message: `Invalid token amount. Expected ${expectedTokens} tokens for ₹${planAmount}`,
      });
    }

    // Check if user exists
    const { data: userProfile, error: userError } = await supabase
      .from('profiles')
      .select('id, email, tokens')
      .eq('id', userId)
      .maybeSingle()

    if (userError || !userProfile) {
      return res.status(400).json({
        success: false,
        message: "User profile not found. Please ensure you're logged in.",
      });
    }

    const orderId = `order_${Date.now()}_${userId.slice(0, 6)}`;
    const returnUrl = `${FRONTEND_URL}/premium-success?order_id={order_id}`;

    // Create payment record BEFORE creating Cashfree order
    const { data: paymentRecord, error: paymentError } = await supabase
      .from('payments')
      .insert({
        user_id: userId,
        order_id: orderId,
        amount: planAmount,
        tokens_purchased: expectedTokens,
        payment_status: 'pending',
        payment_gateway: 'cashfree'
      })
      .select()
      .maybeSingle()


    if (paymentError) {
      console.error("Failed to create payment record:", paymentError);
      return res.status(500).json({
        success: false,
        message: "Failed to initialize payment",
      });
    }

    // Create Cashfree order
    const response = await axios.post(
      `${BASE_URL}/orders`,
      {
        order_id: orderId,
        order_amount: planAmount,
        order_currency: "INR",
        customer_details: {
          customer_id: userId,
          customer_email: email || userProfile.email || "user@example.com",
          customer_phone: phone || "9999999999",
        },
        order_meta: {
          return_url: returnUrl,
          notify_url: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/cashfree-webhook`,
        },
      },
      {
        headers: {
          "Content-Type": "application/json",
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2023-08-01",
        },
      }
    );

    console.log(`✅ Order created: ${orderId} for user ${userId} - ${PLANS[planAmount].name} (${expectedTokens} tokens)`);

    return res.json({
      success: true,
      order: response.data,
      orderId: orderId,
    });

  } catch (error) {
    console.error("Cashfree Create Error:", error.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Order creation failed. Please try again.",
    });
  }
});

// =====================================================
// 2️⃣ VERIFY PAYMENT + UPDATE TOKENS
// =====================================================
router.post("/verify", async (req, res) => {
  try {
    const { orderId, userId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "orderId required",
      });
    }

    console.log(`🔍 Verifying payment for order: ${orderId}`);

    // Check if already processed (prevent double crediting)
    const { data: existingPayment, error: fetchError } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', orderId)
      .maybeSingle()


    if (fetchError || !existingPayment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    // If already processed, return success
    if (existingPayment.payment_status === 'completed') {
      console.log(`ℹ️ Payment already processed: ${orderId}`);
      return res.json({
        success: true,
        message: "Payment already processed",
        tokens: existingPayment.tokens_purchased,
      });
    }

    // Verify order from Cashfree
    const response = await axios.get(
      `${BASE_URL}/orders/${orderId}`,
      {
        headers: {
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
          "x-api-version": "2023-08-01",
        },
      }
    );

    const order = response.data;

    console.log(`📊 Cashfree order status: ${order.order_status}`);

    // Check payment status
    if (order.order_status !== "PAID") {
      // Update payment status
      await supabase
        .from('payments')
        .update({ 
          payment_status: order.order_status.toLowerCase(),
          verified_at: new Date().toISOString()
        })
        .eq('order_id', orderId);

      return res.json({
        success: false,
        message: `Payment ${order.order_status.toLowerCase()}. Please try again.`,
        status: order.order_status,
      });
    }

    const paymentUserId = existingPayment.user_id;
    const tokensToAdd = existingPayment.tokens_purchased;

    // Verify user ID matches (security check)
    if (userId && paymentUserId !== userId) {
      console.error(`⚠️ User ID mismatch! Payment: ${paymentUserId}, Request: ${userId}`);
      return res.status(403).json({
        success: false,
        message: "User verification failed",
      });
    }

    // Add tokens using database function
    const { data: addResult, error: addError } = await supabase
      .rpc('add_tokens_after_payment', {
        p_user_id: paymentUserId,
        p_tokens: tokensToAdd,
        p_order_id: orderId
      });

    if (addError) {
      console.error("Failed to add tokens:", addError);
      return res.status(500).json({
        success: false,
        message: "Failed to credit tokens. Contact support.",
      });
    }

    // Update payment status to completed
    await supabase
      .from('payments')
      .update({ 
        payment_status: 'completed',
        verified_at: new Date().toISOString()
      })
      .eq('order_id', orderId);

    // Get updated token balance
    const { data: updatedProfile } = await supabase
      .from('profiles')
      .select('tokens, subscription_active')
      .eq('id', paymentUserId)
      .maybeSingle()


    console.log(`✅ SUCCESS: Added ${tokensToAdd} tokens to user ${paymentUserId}`);
    console.log(`💰 New balance: ${updatedProfile?.tokens || 0} tokens`);

    return res.json({
      success: true,
      message: "Payment verified successfully!",
      tokens: updatedProfile?.tokens || 0,
      tokensAdded: tokensToAdd,
    });

  } catch (error) {
    console.error("Cashfree Verify Error:", error.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Payment verification failed. Please contact support.",
    });
  }
});

// =====================================================
// 3️⃣ CHECK TOKEN BALANCE (Helper endpoint)
// =====================================================
router.get("/check-balance/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select('tokens, subscription_active, total_greetings_created')
      .eq('id', userId)
      .maybeSingle()


    if (error || !profile) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const canCreateGreeting = profile.tokens >= TOKEN_COST_PER_GREETING;
    const greetingsRemaining = Math.floor(profile.tokens / TOKEN_COST_PER_GREETING);

    return res.json({
      success: true,
      tokens: profile.tokens,
      canCreateGreeting,
      greetingsRemaining,
      subscriptionActive: profile.subscription_active,
      totalCreated: profile.total_greetings_created,
    });

  } catch (error) {
    console.error("Balance check error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to check balance",
    });
  }
});

export default router;
