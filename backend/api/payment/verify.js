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

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required",
      });
    }

    console.log("Verifying order:", orderId);

    // ==============================
    // CALL CASHFREE
    // ==============================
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
    console.log("Cashfree amount:", data.order_amount);

    // ==============================
    // PAYMENT SUCCESS
    // ==============================
    if (data.order_status === "PAID") {

  const { userId } = body;

  if (!userId) {
    return res.status(400).json({
      success: false,
      message: "User ID missing",
    });
  }

  const tokens = data.order_amount == 1 ? 110 : 450;

  // Import supabase client
  const { createClient } = await import("@supabase/supabase-js");

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  // Get current tokens
  const { data: profile } = await supabase
    .from("profiles")
    .select("tokens")
    .eq("id", userId)
    .single();

  const currentTokens = profile?.tokens || 0;
  const newTokens = currentTokens + tokens;

  // Update tokens
  await supabase
    .from("profiles")
    .update({ tokens: newTokens })
    .eq("id", userId);

  // Save transaction
  await supabase
    .from("token_transactions")
    .insert({
      user_id: userId,
      tokens_added: tokens,
      order_id: orderId,
      type: "purchase",
    });

  return res.status(200).json({
    success: true,
    tokensAdded: tokens,
    message: "Payment verified and tokens added",
  });
}

    return res.status(400).json({
      success: false,
      message: "Payment not completed",
    });

  } catch (error) {

    console.error("Verify Payment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Verification failed",
    });
  }
}