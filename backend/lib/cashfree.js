// Cashfree helpers. Cashfree stays the payment gateway; only hardening is added here.
import crypto from "node:crypto";

export function cashfreeBase(env = process.env) {
  return env.CASHFREE_ENV === "sandbox" ? "https://sandbox.cashfree.com/pg" : "https://api.cashfree.com/pg";
}

export function cashfreeHeaders(env = process.env) {
  return {
    "Content-Type": "application/json",
    "x-client-id": env.CASHFREE_APP_ID,
    "x-client-secret": env.CASHFREE_SECRET_KEY,
    "x-api-version": "2023-08-01",
  };
}

/** Existing token pricing, unchanged: Rs5 -> 110, Rs20 -> 450, otherwise 100 tokens per rupee. */
export function tokensForAmount(amount) {
  const a = Number(amount);
  if (a === 5) return 110;
  if (a === 20) return 450;
  return Math.floor(a * 100);
}

/** Server-to-server order lookup: the only source of truth for "was this paid". */
export async function fetchOrder(orderId, { fetchImpl = fetch, env = process.env } = {}) {
  const res = await fetchImpl(`${cashfreeBase(env)}/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
    headers: cashfreeHeaders(env),
  });
  if (!res.ok) return { ok: false, status: res.status };
  return { ok: true, order: await res.json() };
}

/** Cashfree docs: base64(HMAC-SHA256(timestamp + rawBody, clientSecret)); compare in constant time. */
export function verifyWebhookSignature({ rawBody, timestamp, signature, secret }) {
  if (!rawBody || !timestamp || !signature || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(timestamp + rawBody).digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function readRawBody(req) {
  if (typeof req.rawBody === "string") return req.rawBody;
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString("utf8");
  const chunks = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  return Buffer.concat(chunks).toString("utf8");
}
