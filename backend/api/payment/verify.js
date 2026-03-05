import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {

  // CORS FIX
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {

    const { orderId, userId, amount } = req.body;

    if (!orderId || !userId) {
      return res.status(400).json({
        success: false,
        message: "Missing orderId or userId",
      });
    }

    let tokens = 0;

    if (amount === 1) tokens = 110;
    if (amount === 2) tokens = 450;

    if (tokens === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid amount",
      });
    }

    // get current tokens
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("tokens")
      .eq("id", userId)
      .single();

    if (profileError) {
      return res.status(500).json({
        success: false,
        message: "User not found",
      });
    }

    const newTokens = (profile.tokens || 0) + tokens;

    // update tokens
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ tokens: newTokens })
      .eq("id", userId);

    if (updateError) {
      return res.status(500).json({
        success: false,
        message: "Token update failed",
      });
    }

    // save transaction
    await supabase.from("token_transactions").insert({
      user_id: userId,
      amount: tokens,
      order_id: orderId,
      type: "purchase",
      balance_after: newTokens,
    });

    return res.status(200).json({
      success: true,
      tokensAdded: tokens,
      balance: newTokens,
    });

  } catch (error) {

    console.error("Verify Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Verification failed",
    });

  }
}