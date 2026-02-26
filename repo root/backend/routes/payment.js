import express from "express";
import axios from "axios";
import { createClient } from "@supabase/supabase-js";

const router = express.Router();

// ================================
// REQUIRED ENV VALIDATION
// ================================
if (
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
  !process.env.CASHFREE_APP_ID ||
  !process.env.CASHFREE_SECRET_KEY
) {
  throw new Error("Missing required environment variables");
}

// ================================
// SUPABASE ADMIN CLIENT
// ================================
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ================================
// CASHFREE CONFIG
// ================================
const isProduction = process.env.CASHFREE_ENVIRONMENT === "PRODUCTION";

const BASE_URL = isProduction
  ? "https://api.cashfree.com/pg"
  : "https://sandbox.cashfree.com/pg";

const FRONTEND_URL =
  process.env.FRONTEND_URL || "https://special-wishes-kohl.vercel.app/";

const BACKEND_URL =
  process.env.BACKEND_URL || "https://specialwishes-backend.vercel.app/";

console.log("ENV:", process.env.CASHFREE_ENVIRONMENT);
console.log("BASE_URL:", BASE_URL);
console.log("APP_ID:", process.env.CASHFREE_APP_ID);
console.log("SECRET EXISTS:", !!process.env.CASHFREE_SECRET_KEY);


// ================================
// PLAN CONFIG
// ================================
const PLANS = {
  5: { tokens: 100, name: "Starter Plan" },
  20: { tokens: 400, name: "Pro Plan" },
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

    const planAmount = Number(amount);

    if (!PLANS[planAmount]) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan selected",
      });
    }

    const expectedTokens = PLANS[planAmount].tokens;

    if (Number(tokens) !== expectedTokens) {
      return res.status(400).json({
        success: false,
        message: "Token mismatch for selected plan",
      });
    }

    const { data: userProfile } = await supabase
      .from("profiles")
      .select("id, email")
      .eq("id", userId)
      .maybeSingle();

    if (!userProfile) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const orderId = `order_${Date.now()}_${userId.slice(0, 6)}`;

    await supabase.from("payments").insert({
      user_id: userId,
      order_id: orderId,
      amount: planAmount,
      tokens_purchased: expectedTokens,
      payment_status: "pending",
      payment_gateway: "cashfree",
    });

    const response = await axios.post(
      `${BASE_URL}/orders`,
      {
        order_id: orderId,
        order_amount: planAmount,
        order_currency: "INR",
        customer_details: {
          customer_id: userId,
          customer_email: email || userProfile.email,
          customer_phone: phone || "9999999999",
        },
        order_meta: {
          return_url: `${FRONTEND_URL}/premium-success?order_id={order_id}`,
          notify_url: `${BACKEND_URL}/api/payment/verify`,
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

    return res.json({
      success: true,
      order: response.data,
      orderId,
    });

  } catch (error) {
    console.error("Create order error:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Order creation failed",
    });
  }
});

// =====================================================
// 2️⃣ VERIFY PAYMENT
// =====================================================
router.post("/verify", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "orderId required",
      });
    }

    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("order_id", orderId)
      .maybeSingle();

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment record not found",
      });
    }

    if (payment.payment_status === "completed") {
      return res.json({
        success: true,
        message: "Already processed",
      });
    }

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
    const status = order.order_status;

    // ================================
    // HANDLE STATUS CORRECTLY
    // ================================

    if (status === "PAID") {
      // Credit tokens
      const { error } = await supabase.rpc(
        "add_tokens_after_payment",
        {
          p_user_id: payment.user_id,
          p_tokens: payment.tokens_purchased,
          p_order_id: orderId,
        }
      );

      if (error) {
        console.error(error);
        return res.status(500).json({
          success: false,
          message: "Failed to credit tokens",
        });
      }

      await supabase
        .from("payments")
        .update({
          payment_status: "completed",
          verified_at: new Date().toISOString(),
        })
        .eq("order_id", orderId);

      return res.json({
        success: true,
        message: "Payment verified and tokens credited",
      });
    }

    // If cancelled
    if (status === "CANCELLED") {
      await supabase
        .from("payments")
        .update({ payment_status: "cancelled" })
        .eq("order_id", orderId);

      return res.json({
        success: false,
        message: "Payment cancelled",
      });
    }

    // If expired or failed
    if (status === "EXPIRED" || status === "FAILED") {
      await supabase
        .from("payments")
        .update({ payment_status: "failure" })
        .eq("order_id", orderId);

      return res.json({
        success: false,
        message: "Payment failed",
      });
    }

    // If still active
    await supabase
      .from("payments")
      .update({ payment_status: "pending" })
      .eq("order_id", orderId);

    return res.json({
      success: false,
      message: "Payment still pending",
    });

  } catch (error) {
    console.error("Verify error:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Verification failed",
    });
  }
});

// =====================================================
// 3️⃣ CHECK BALANCE
// =====================================================
router.get("/balance/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: profile } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .maybeSingle();

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      tokens: profile.tokens,
      greetingsRemaining: Math.floor(
        profile.tokens / TOKEN_COST_PER_GREETING
      ),
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Balance check failed",
    });
  }
});

export default router;