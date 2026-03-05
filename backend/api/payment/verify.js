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
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {

    const { orderId, userId } = req.body;

    if (!orderId || !userId) {
      return res.status(400).json({
        success: false,
        message: "orderId and userId required"
      });
    }

    /* -------------------------------- */
    /* 1️⃣ Check payment record */
    /* -------------------------------- */

    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .select("*")
      .eq("order_id", orderId)
      .single();

    if (paymentError || !payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found"
      });
    }

    /* -------------------------------- */
    /* 2️⃣ Decide tokens */
    /* -------------------------------- */

    let tokensToAdd = 0;

    if (payment.amount == 1) tokensToAdd = 110;
    if (payment.amount == 2) tokensToAdd = 450;

    if (tokensToAdd === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment amount"
      });
    }

    /* -------------------------------- */
    /* 3️⃣ Get current tokens */
    /* -------------------------------- */

    const { data: profile } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    const currentTokens = profile?.tokens || 0;
    const newBalance = currentTokens + tokensToAdd;

    /* -------------------------------- */
    /* 4️⃣ Update token balance */
    /* -------------------------------- */

    await supabase
      .from("profiles")
      .update({ tokens: newBalance })
      .eq("id", userId);

    /* -------------------------------- */
    /* 5️⃣ Save transaction */
    /* -------------------------------- */

    await supabase
      .from("token_transactions")
      .insert({
        user_id: userId,
        transaction_type: "purchase",
        amount: tokensToAdd,
        balance_after: newBalance,
        order_id: orderId
      });

    return res.status(200).json({
      success: true,
      tokensAdded: tokensToAdd
    });

  } catch (error) {

    console.error("VERIFY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Verification failed"
    });

  }
}