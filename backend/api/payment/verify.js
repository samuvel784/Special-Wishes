import { supabase as defaultSupabase } from "../../services/supabaseClient.js";
import { setCors, parseJsonBody, getAuthedUser } from "../../lib/http.js";
import { fetchOrder, tokensForAmount } from "../../lib/cashfree.js";

/**
 * Called by the success page. Tokens are credited only when:
 *   1. the caller is authenticated (user id comes from the access token, NOT the request body),
 *   2. Cashfree itself (server-to-server) reports the order PAID,
 *   3. the order belongs to the caller,
 *   4. the atomic credit_tokens_for_order() RPC claims it (idempotent; shared with the webhook).
 * Response shape unchanged: { success, message, tokensAdded, newBalance, alreadyProcessed }.
 */
export function verifyHandler({ supabase = defaultSupabase, fetchImpl = fetch, env = process.env } = {}) {
  return async function handler(req, res) {
    setCors(res, env);
    if (req.method === "OPTIONS") return res.status(200).end();
    if (req.method !== "POST") return res.status(405).json({ success: false, message: "Method not allowed" });

    try {
      const user = await getAuthedUser(req, supabase);
      if (!user) return res.status(401).json({ success: false, message: "Authentication required" });

      const { orderId } = parseJsonBody(req);
      if (!orderId || typeof orderId !== "string" || orderId.length > 100) {
        return res.status(400).json({ success: false, message: "Order ID is required" });
      }
      if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
        return res.status(500).json({ success: false, message: "Payment is not configured" });
      }

      const looked = await fetchOrder(orderId, { fetchImpl, env });
      if (!looked.ok) return res.status(400).json({ success: false, message: "Payment verification failed with Cashfree" });
      const order = looked.order;
      if (order.order_status !== "PAID") {
        return res.status(400).json({ success: false, message: `Payment not completed. Status: ${order.order_status}` });
      }

      // Ownership: the pending row written at create-order is authoritative.
      const { data: row } = await supabase.from("payments").select("user_id,plan_id").eq("order_id", orderId).maybeSingle();
      if (row) {
        if (row.user_id !== user.id) return res.status(403).json({ success: false, message: "This order belongs to another account" });
      } else {
        // Orders created before this hardening have no pending row: fall back to the verified email on the order.
        const orderEmail = String(order.customer_details?.customer_email || "").toLowerCase();
        if (!user.email || orderEmail !== user.email.toLowerCase()) {
          return res.status(403).json({ success: false, message: "This order belongs to another account" });
        }
      }

      const amount = parseFloat(order.order_amount);

      if (row?.plan_id) {
        // Plan purchase: grant only after Cashfree reports PAID, once per order (idempotent), to the order's owner.
        const { data: granted, error: planError } = await supabase.rpc("grant_plan_for_order", {
          p_order_id: orderId, p_user_id: user.id, p_amount: amount,
        });
        if (planError) {
          console.error("verify: plan grant failed", planError.code);
          const mismatch = /order_owner_mismatch/.test(planError.message || "");
          return res.status(mismatch ? 403 : 500).json({ success: false, message: mismatch ? "This order belongs to another account" : "Failed to activate plan" });
        }
        const newly = granted?.granted === true;
        return res.status(200).json({
          success: true, plan: true, planName: granted?.plan ?? null, expiresAt: granted?.expires_at ?? null, amount,
          message: newly ? "Payment verified and plan activated" : "Plan already activated for this payment",
          tokensAdded: 0, newBalance: null, alreadyProcessed: !newly,
        });
      }

      const tokens = tokensForAmount(amount);
      const { data: result, error } = await supabase.rpc("credit_tokens_for_order", {
        p_order_id: orderId, p_user_id: user.id, p_tokens: tokens, p_amount: amount,
      });
      if (error) {
        console.error("verify: credit failed", error.code);
        const mismatch = /order_owner_mismatch/.test(error.message || "");
        return res.status(mismatch ? 403 : 500).json({ success: false, message: mismatch ? "This order belongs to another account" : "Failed to add tokens" });
      }
      const credited = result?.credited === true;
      return res.status(200).json({
        success: true,
        message: credited ? "Payment verified and tokens added successfully" : "Tokens already added for this payment",
        tokensAdded: tokens,
        newBalance: result?.balance ?? null,
        amount,
        alreadyProcessed: !credited,
      });
    } catch (e) {
      console.error("verify internal error:", e?.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  };
}

export default verifyHandler();
