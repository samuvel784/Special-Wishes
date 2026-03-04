import crypto from "crypto";
import supabase from "../../config/supabaseClient.js";

// Cashfree webhook secret (set this in Vercel environment variables)
const webhookSecret = process.env.CASHFREE_WEBHOOK_SECRET;

module.exports = async function handler(req, res) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const signature = req.headers["x-webhook-signature"];

    if (!signature) {
      return res.status(400).json({ error: "Missing signature" });
    }

    // IMPORTANT:
    // Vercel automatically parses JSON body.
    // To verify signature correctly, use raw body if available.
    const rawBody = JSON.stringify(req.body);

    // Generate expected signature
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("base64");

    if (signature !== expectedSignature) {
      return res.status(400).json({ error: "Invalid signature" });
    }

    const { order_id, order_status, customer_details } = req.body;

    console.log("Webhook received:", order_id, order_status);

    if (order_status === "PAID") {
      const userId = customer_details?.customer_id;

      if (!userId) {
        return res.status(400).json({ error: "Missing customer ID" });
      }

      const expiryDate = new Date();
      expiryDate.setMonth(expiryDate.getMonth() + 1);

      const { error } = await supabase
        .from("users")
        .update({
          is_premium: true,
          greetings_limit: 10,
          greetings_used: 0,
          subscription_expiry: expiryDate.toISOString(),
        })
        .eq("id", userId);

      if (error) {
        console.error("Supabase update error:", error);
        return res.status(500).json({ error: "Database update failed" });
      }

      console.log("Premium activated for:", userId);
    }

    return res.status(200).json({ status: "ok" });

  } catch (err) {
    console.error("Webhook error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}