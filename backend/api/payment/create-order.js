import crypto from "node:crypto";
import { supabase as defaultSupabase } from "../../services/supabaseClient.js";
import { setCors, parseJsonBody, getAuthedUser } from "../../lib/http.js";
import { cashfreeBase, cashfreeHeaders, tokensForAmount } from "../../lib/cashfree.js";

// A signed-in user may create at most this many payment orders in the window. Checkout is a
// deliberate action; anything above this is retry loops or card-testing/abuse.
const PAYMENT_WINDOW_MS = 10 * 60 * 1000;
const PAYMENT_MAX_PER_WINDOW = 5;

/**
 * Creates a Cashfree order for the AUTHENTICATED user and records it as pending, bound to that user.
 * Request/response shape is unchanged: { amount, customerName, customerEmail, customerPhone }
 *   -> { success, orderId, paymentSessionId }
 * Added: Authorization: Bearer <supabase access token> is required; order ids are unguessable.
 */
export function createOrderHandler({ supabase = defaultSupabase, fetchImpl = fetch, env = process.env } = {}) {
  return async function handler(req, res) {
    setCors(res, env);
    if (req.method === "OPTIONS") return res.status(200).end();
    if (req.method !== "POST") return res.status(405).json({ message: "Method Not Allowed" });

    try {
      const user = await getAuthedUser(req, supabase);
      if (!user) return res.status(401).json({ success: false, message: "Authentication required" });

      // Rate limit per account, stored in the database so it works across serverless instances.
      // On a query error we continue: the order insert below still needs the database, so a real
      // outage fails there anyway, and we do not want a transient read error to block checkout.
      const since = new Date(Date.now() - PAYMENT_WINDOW_MS).toISOString();
      const { count, error: rateLimitError } = await supabase
        .from("payments")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .gte("created_at", since);
      if (!rateLimitError && typeof count === "number" && count >= PAYMENT_MAX_PER_WINDOW) {
        return res.status(429).json({
          success: false,
          message: "Too many payment attempts. Please wait a few minutes and try again.",
        });
      }

      const { amount, customerName, customerPhone, planId } = parseJsonBody(req);

      // Plan checkout: the price and the plan come ONLY from the database. A client-sent amount is ignored.
      let plan = null;
      if (planId !== undefined && planId !== null) {
        if (typeof planId !== "string" || planId.length > 64) {
          return res.status(400).json({ success: false, message: "Invalid plan" });
        }
        const { data } = await supabase.from("plans").select("id,price_inr,is_active").eq("id", planId).maybeSingle();
        if (!data || data.is_active !== true || !(Number(data.price_inr) > 0)) {
          return res.status(400).json({ success: false, message: "This plan is not available" });
        }
        plan = data;
      }

      const numericAmount = plan ? Number(plan.price_inr) : Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 100000) {
        return res.status(400).json({ success: false, message: "Invalid amount value" });
      }
      if (!customerPhone) {
        return res.status(400).json({ success: false, message: "Amount, email and phone are required" });
      }
      if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
        return res.status(500).json({ success: false, message: "Payment is not configured" });
      }

      const orderId = "order_" + crypto.randomBytes(12).toString("hex");
      const tokens = plan ? 0 : tokensForAmount(numericAmount); // a plan order buys no tokens

      // Bind the order to the user BEFORE the customer can pay.
      const { error: insertError } = await supabase.from("payments").insert({
        user_id: user.id, order_id: orderId, amount: numericAmount,
        tokens_purchased: tokens, payment_status: "pending", payment_gateway: "cashfree",
        ...(plan ? { plan_id: plan.id } : {}),
      });
      if (insertError) {
        console.error("create-order: could not record order", insertError.code);
        return res.status(500).json({ success: false, message: "Could not create order" });
      }

      const frontend = env.FRONTEND_URL || "https://special-wishes-kohl.vercel.app";
      // If Cashfree never creates the order, the pending row must not be left looking like a purchase
      // in progress. Marking it failed keeps the table honest and stops verify from retrying it.
      const markFailed = () => supabase.from("payments").update({ payment_status: "failed" }).eq("order_id", orderId);

      let cf;
      try {
        cf = await fetchImpl(`${cashfreeBase(env)}/orders`, {
          method: "POST",
          headers: cashfreeHeaders(env),
          body: JSON.stringify({
            order_id: orderId,
            order_amount: numericAmount,
            order_currency: "INR",
            customer_details: {
              customer_id: user.id,
              customer_name: customerName || "Customer",
              customer_email: user.email, // from the verified session, not the request body
              customer_phone: String(customerPhone),
            },
            order_meta: { return_url: `${frontend}/premium-success?order_id={order_id}` },
          }),
        });
      } catch (e) {
        await markFailed();
        console.error("create-order: Cashfree unreachable", e?.message);
        return res.status(502).json({ success: false, message: "Could not reach the payment provider" });
      }

      const data = await cf.json();
      if (!cf.ok) {
        await markFailed();
        console.error("create-order: Cashfree error", cf.status);
        return res.status(cf.status).json({ success: false, message: data?.message || "Cashfree API error" });
      }
      return res.status(200).json({ success: true, orderId: data.order_id, paymentSessionId: data.payment_session_id });
    } catch (e) {
      console.error("create-order internal error:", e?.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  };
}

export default createOrderHandler();
