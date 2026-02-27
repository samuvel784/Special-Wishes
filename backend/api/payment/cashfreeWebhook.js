import express from "express";
import crypto from "crypto";
import supabase from "../../config/supabaseClient.js";




const router = express.Router();



// Cashfree webhook secret (set this in env)
const webhookSecret = process.env.CASHFREE_WEBHOOK_SECRET;

router.post("/cashfree-webhook", express.json(), async (req, res) => {
  try {
    const signature = req.headers["x-webhook-signature"];
    const rawBody = JSON.stringify(req.body);

    // Verify signature
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("base64");

    if (signature !== expectedSignature) {
      return res.status(400).json({ error: "Invalid signature" });
    }

    const { order_id, order_status, customer_details } = req.body;

    if (order_status === "PAID") {
      const userId = customer_details.customer_id;

      const expiryDate = new Date();
      expiryDate.setMonth(expiryDate.getMonth() + 1);

      await supabase
        .from("users")
        .update({
          is_premium: true,
          greetings_limit: 10,
          greetings_used: 0,
          subscription_expiry: expiryDate
        })
        .eq("id", userId);

      console.log("Premium activated for:", userId);
    }

    res.status(200).json({ status: "ok" });

  } catch (err) {
    console.error("Webhook error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
