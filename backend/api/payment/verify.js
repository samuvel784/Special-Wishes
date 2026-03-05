import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {

  // ✅ CORS HEADERS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // ✅ PREFLIGHT REQUEST
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {

    const { orderId, userId } = req.body;

    if (!orderId || !userId) {
      return res.status(400).json({
        success: false,
        message: "Missing orderId or userId"
      });
    }

    /* -------- GET PAYMENT -------- */

    const { data: payment } = await supabase
      .from("payments")
      .select("*")
      .eq("order_id", orderId)
      .single();

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found"
      });
    }

    /* -------- TOKEN LOGIC -------- */

    let tokens = 0;

    if (payment.amount == 1) tokens = 110;
    if (payment.amount == 2) tokens = 450;

    if (tokens === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount"
      });
    }

    /* -------- GET USER TOKENS -------- */

    const { data: profile } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    const current = profile?.tokens || 0;
    const newBalance = current + tokens;

    /* -------- UPDATE TOKENS -------- */

    await supabase
      .from("profiles")
      .update({ tokens: newBalance })
      .eq("id", userId);

    /* -------- SAVE TRANSACTION -------- */

    await supabase
      .from("token_transactions")
      .insert({
        user_id: userId,
        transaction_type: "purchase",
        amount: tokens,
        balance_after: newBalance,
        order_id: orderId
      });

    return res.status(200).json({
      success: true,
      tokensAdded: tokens
    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Verification failed"
    });

  }
}