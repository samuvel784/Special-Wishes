import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {

    const { orderId, userId, tokens, amount } = req.body;

    if (!orderId || !userId) {
      return res.status(400).json({
        success: false,
        message: "Missing orderId or userId"
      });
    }

    /* Get current tokens */
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    if (profileError) {
      throw profileError;
    }

    const currentTokens = profile.tokens || 0;
    const newTokens = currentTokens + tokens;

    /* Update tokens in profiles */
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ tokens: newTokens })
      .eq("id", userId);

    if (updateError) {
      throw updateError;
    }

    /* Insert payment record */
    await supabase.from("payments").insert({
      order_id: orderId,
      user_id: userId,
      amount: amount,
      tokens_purchased: tokens,
      payment_status: "success",
      payment_gateway: "cashfree"
    });

    /* Insert token transaction */
    await supabase.from("token_transactions").insert({
      user_id: userId,
      transaction_type: "credit",
      amount: tokens,
      balance_after: newTokens,
      order_id: orderId
    });

    return res.status(200).json({
      success: true,
      message: "Payment verified and tokens added"
    });

  } catch (error) {

    console.error("VERIFY ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Verification failed"
    });
  }
}