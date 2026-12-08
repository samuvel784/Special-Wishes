import { supabase as defaultSupabase } from "../../services/supabaseClient.js";
import { fetchOrder, readRawBody, tokensForAmount, verifyWebhookSignature } from "../../lib/cashfree.js";

// The signature covers the EXACT bytes Cashfree sent, so the body must not be pre-parsed.
export const config = { api: { bodyParser: false } };

/**
 * Cashfree webhook. Verified signature -> re-confirm PAID with Cashfree -> atomic idempotent credit.
 * It shares credit_tokens_for_order() with /verify, so webhook + browser verify can never double-credit.
 * (The previous version hashed re-serialised JSON without the timestamp, so it could never validate a
 *  real Cashfree call, and it updated a `users` table that is not part of this schema.)
 */
export function webhookHandler({ supabase = defaultSupabase, fetchImpl = fetch, env = process.env } = {}) {
  return async function handler(req, res) {
    if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });
    try {
      const secret = env.CASHFREE_WEBHOOK_SECRET || env.CASHFREE_SECRET_KEY;
      const rawBody = await readRawBody(req);
      const valid = verifyWebhookSignature({
        rawBody,
        timestamp: req.headers["x-webhook-timestamp"],
        signature: req.headers["x-webhook-signature"],
        secret,
      });
      if (!valid) return res.status(401).json({ error: "Invalid signature" });

      let payload;
      try { payload = JSON.parse(rawBody); } catch { return res.status(400).json({ error: "Invalid payload" }); }
      const orderId = payload?.data?.order?.order_id || payload?.order_id;
      if (!orderId) return res.status(200).json({ status: "ignored" });

      // Never trust the payload's status; ask Cashfree.
      const looked = await fetchOrder(orderId, { fetchImpl, env });
      if (!looked.ok) return res.status(502).json({ error: "Could not confirm order" }); // Cashfree will retry
      if (looked.order.order_status !== "PAID") return res.status(200).json({ status: "not_paid" });

      const { data: row } = await supabase.from("payments").select("user_id,plan_id").eq("order_id", orderId).maybeSingle();
      if (!row) {
        // No owner on record (legacy order): leave it to the authenticated /verify path.
        console.warn("webhook: paid order without a pending record; deferring to /verify");
        return res.status(200).json({ status: "deferred" });
      }
      const amount = parseFloat(looked.order.order_amount);
      if (row.plan_id) {
        const { error: planError } = await supabase.rpc("grant_plan_for_order", {
          p_order_id: orderId, p_user_id: row.user_id, p_amount: amount,
        });
        if (planError) {
          console.error("webhook: plan grant failed", planError.code);
          return res.status(500).json({ error: "Grant failed" }); // retried by Cashfree; the grant is idempotent
        }
        return res.status(200).json({ status: "ok" });
      }
      const { error } = await supabase.rpc("credit_tokens_for_order", {
        p_order_id: orderId, p_user_id: row.user_id, p_tokens: tokensForAmount(amount), p_amount: amount,
      });
      if (error) {
        console.error("webhook: credit failed", error.code);
        return res.status(500).json({ error: "Credit failed" }); // retried by Cashfree; credit is idempotent
      }
      return res.status(200).json({ status: "ok" });
    } catch (e) {
      console.error("webhook error:", e?.message);
      return res.status(500).json({ error: "Server error" });
    }
  };
}

export default webhookHandler();
