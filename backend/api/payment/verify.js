import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {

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
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed",
    });
  }

  try {

    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body)
        : req.body || {};

    const { orderId, userId } = body;

    if (!orderId || !userId) {
      return res.status(400).json({
        success: false,
        message: "Order ID and User ID required",
      });
    }

    console.log("Verifying order:", orderId);

    // =========================
    // VERIFY ORDER FROM CASHFREE
    // =========================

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
      console.error("Cashfree verify error:", data);

      return res.status(400).json({
        success: false,
        message: "Failed to verify payment",
      });
    }

    console.log("Cashfree order status:", data.order_status);

    if (data.order_status !== "PAID") {
      return res.status(400).json({
        success: false,
        message: "Payment not completed",
      });
    }

    // =========================
    // TOKEN CALCULATION
    // =========================

    const amount = Number(data.order_amount);

    let tokens = 0;

    if (amount === 1) {
      tokens = 110;
    }

    if (amount === 2) {
      tokens = 450;
    }

    if (tokens === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase amount",
      });
    }

    // =========================
    // CHECK DUPLICATE ORDER
    // =========================

    const { data: existing } = await supabase
      .from("token_transactions")
      .select("id")
      .eq("order_id", orderId)
      .single();

    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Order already processed",
      });
    }

    // =========================
    // GET CURRENT TOKENS
    // =========================

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    if (profileError) {
      console.error(profileError);
      return res.status(500).json({
        success: false,
        message: "Profile fetch failed",
      });
    }

    const currentTokens = profile?.tokens || 0;
    const newBalance = currentTokens + tokens;

    // =========================
    // UPDATE TOKEN BALANCE
    // =========================

    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        tokens: newBalance,
      })
      .eq("id", userId);

    if (updateError) {
      console.error(updateError);
      return res.status(500).json({
        success: false,
        message: "Token update failed",
      });
    }

    // =========================
    // INSERT TOKEN TRANSACTION
    // =========================

    const { error: insertError } = await supabase
      .from("token_transactions")
      .insert([
        {
          user_id: userId,
          transaction_type: "purchase",
          amount: tokens,
          balance_after: newBalance,
          order_id: orderId,
        },
      ]);

    if (insertError) {
      console.error(insertError);
    }

    return res.status(200).json({
      success: true,
      tokensAdded: tokens,
      balance: newBalance,
      message: "Payment verified and tokens added",
    });

  } catch (error) {

    console.error("Verify error:", error);

    return res.status(500).json({
      success: false,
      message: "Verification failed",
    });
  }
}