// node --test tests/backend/payment.test.mjs
// Handlers are tested with injected fakes: no network, no secrets. (Live Cashfree sandbox is NOT exercised here.)
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";

process.env.SUPABASE_URL = "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-not-a-real-key";
const { createOrderHandler } = await import("../../backend/api/payment/create-order.js");
const { verifyHandler } = await import("../../backend/api/payment/verify.js");
const { webhookHandler } = await import("../../backend/api/payment/cashfreeWebhook.js");
const { verifyWebhookSignature, tokensForAmount } = await import("../../backend/lib/cashfree.js");

const ENV = { CASHFREE_APP_ID: "app", CASHFREE_SECRET_KEY: "test-secret", FRONTEND_URL: "https://x.test" };
const USERS = { "tok-alice": { id: "u-alice", email: "alice@x.dev" }, "tok-bob": { id: "u-bob", email: "bob@x.dev" } };

function fakeSupabase({ payments = {}, plans = {}, rpcResult = { credited: true, balance: 110 }, grantResult = { granted: true, plan: 'Test Plan', expires_at: '2099-01-01' }, recentOrders = 0 } = {}) {
  const calls = { rpc: [], inserts: [] };
  return {
    calls,
    auth: { getUser: async (t) => (USERS[t] ? { data: { user: USERS[t] }, error: null } : { data: { user: null }, error: { message: "bad" } }) },
    from: (table) => ({
      select: (_columns, options) => ({
        eq: (_column, id) => ({
          maybeSingle: async () => ({ data: (table === 'plans' ? plans : payments)[id] ?? null }),
          // The rate-limit query is a head count of this user's recent orders.
          gte: async () => ({ count: table === 'payments' && options?.head ? recentOrders : 0, error: null }),
        }),
      }),
      insert: async (row) => { calls.inserts.push(row); return { error: null }; },
    }),
    rpc: async (name, args) => { calls.rpc.push({ name, args }); return { data: name === 'grant_plan_for_order' ? grantResult : rpcResult, error: null }; },
  };
}
const cfFetch = (order, ok = true) => async () => ({ ok, status: ok ? 200 : 404, json: async () => order });
function mockRes() {
  const r = { headers: {}, code: 200, body: null };
  r.setHeader = (k, v) => { r.headers[k] = v; };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  r.end = () => r;
  return r;
}
const req = (token, body, method = "POST") => ({ method, headers: token ? { authorization: `Bearer ${token}` } : {}, body });
const PAID = { order_status: "PAID", order_amount: 5, customer_details: { customer_email: "alice@x.dev" } };

test("tokensForAmount keeps the existing pricing", () => {
  assert.equal(tokensForAmount(5), 110);
  assert.equal(tokensForAmount(20), 450);
  assert.equal(tokensForAmount(7), 700);
});

test("create-order: unauthenticated is rejected, nothing recorded", async () => {
  const sb = fakeSupabase(); const res = mockRes();
  await createOrderHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch({}) })(req(null, { amount: 5, customerPhone: "1" }), res);
  assert.equal(res.code, 401); assert.equal(sb.calls.inserts.length, 0);
});

test("create-order: records a pending order bound to the token's user, with an unguessable id; ignores body email", async () => {
  const sb = fakeSupabase(); const res = mockRes(); let sent;
  const f = async (_u, init) => { sent = JSON.parse(init.body); return { ok: true, status: 200, json: async () => ({ order_id: sent.order_id, payment_session_id: "s" }) }; };
  await createOrderHandler({ supabase: sb, env: ENV, fetchImpl: f })(req("tok-alice", { amount: 5, customerPhone: "9", customerEmail: "evil@x.dev" }), res);
  assert.equal(res.code, 200);
  assert.equal(sb.calls.inserts[0].user_id, "u-alice");
  assert.equal(sb.calls.inserts[0].payment_status, "pending");
  assert.equal(sb.calls.inserts[0].tokens_purchased, 110);
  assert.match(sb.calls.inserts[0].order_id, /^order_[0-9a-f]{24}$/);
  assert.equal(sent.customer_details.customer_email, "alice@x.dev");
});

test("create-order: rejects a user who has created too many orders in the window", async () => {
  const sb = fakeSupabase({ recentOrders: 5 }); const res = mockRes();
  let fetched = false;
  const f = async () => { fetched = true; return { ok: true, status: 200, json: async () => ({}) }; };
  await createOrderHandler({ supabase: sb, env: ENV, fetchImpl: f })(req("tok-alice", { amount: 5, customerPhone: "1" }), res);
  assert.equal(res.code, 429);
  assert.equal(sb.calls.inserts.length, 0);
  assert.equal(fetched, false);
});

test("create-order: rejects non-positive / absurd amounts", async () => {
  for (const amount of [0, -5, "abc", 1e9]) {
    const res = mockRes();
    await createOrderHandler({ supabase: fakeSupabase(), env: ENV, fetchImpl: cfFetch({}) })(req("tok-alice", { amount, customerPhone: "1" }), res);
    assert.equal(res.code, 400, String(amount));
  }
});

test("verify: no token -> 401 and no credit", async () => {
  const sb = fakeSupabase(); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(req(null, { orderId: "o1", userId: "u-alice" }), res);
  assert.equal(res.code, 401); assert.equal(sb.calls.rpc.length, 0);
});

test("verify: credits the TOKEN's user and ignores a forged userId in the body", async () => {
  const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } } }); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(req("tok-alice", { orderId: "o1", userId: "u-bob" }), res);
  assert.equal(res.code, 200);
  assert.equal(sb.calls.rpc[0].args.p_user_id, "u-alice");
  assert.equal(sb.calls.rpc[0].args.p_tokens, 110);
  assert.equal(res.body.alreadyProcessed, false);
});

test("verify: bob cannot claim alice's paid order (row owner mismatch)", async () => {
  const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } } }); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(req("tok-bob", { orderId: "o1" }), res);
  assert.equal(res.code, 403); assert.equal(sb.calls.rpc.length, 0);
});

test("verify: legacy order without a row is bound by the order's verified email", async () => {
  const ok = fakeSupabase(); const r1 = mockRes();
  await verifyHandler({ supabase: ok, env: ENV, fetchImpl: cfFetch(PAID) })(req("tok-alice", { orderId: "legacy" }), r1);
  assert.equal(r1.code, 200);
  const bad = fakeSupabase(); const r2 = mockRes();
  await verifyHandler({ supabase: bad, env: ENV, fetchImpl: cfFetch(PAID) })(req("tok-bob", { orderId: "legacy" }), r2);
  assert.equal(r2.code, 403); assert.equal(bad.calls.rpc.length, 0);
});

test("verify: unpaid or unknown orders never credit", async () => {
  for (const order of [{ ...PAID, order_status: "ACTIVE" }, { ...PAID, order_status: "EXPIRED" }]) {
    const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } } }); const res = mockRes();
    await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(order) })(req("tok-alice", { orderId: "o1" }), res);
    assert.equal(res.code, 400); assert.equal(sb.calls.rpc.length, 0);
  }
  const sb = fakeSupabase(); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch({}, false) })(req("tok-alice", { orderId: "o1" }), res);
  assert.equal(res.code, 400); assert.equal(sb.calls.rpc.length, 0);
});

test("verify: already-credited order reports alreadyProcessed (idempotent replay)", async () => {
  const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } }, rpcResult: { credited: false, balance: 110 } }); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(req("tok-alice", { orderId: "o1" }), res);
  assert.equal(res.code, 200); assert.equal(res.body.alreadyProcessed, true);
});

// ---- webhook ----
const sign = (ts, raw, secret = ENV.CASHFREE_SECRET_KEY) => crypto.createHmac("sha256", secret).update(ts + raw).digest("base64");
const whReq = (raw, headers) => ({ method: "POST", headers, rawBody: raw });
const evt = JSON.stringify({ type: "PAYMENT_SUCCESS_WEBHOOK", data: { order: { order_id: "o1" } } });

test("webhook signature follows Cashfree's documented algorithm", () => {
  const ts = "1746426425612";
  assert.equal(verifyWebhookSignature({ rawBody: evt, timestamp: ts, signature: sign(ts, evt), secret: ENV.CASHFREE_SECRET_KEY }), true);
  assert.equal(verifyWebhookSignature({ rawBody: evt + " ", timestamp: ts, signature: sign(ts, evt), secret: ENV.CASHFREE_SECRET_KEY }), false);
  assert.equal(verifyWebhookSignature({ rawBody: evt, timestamp: ts, signature: "x", secret: ENV.CASHFREE_SECRET_KEY }), false);
});

test("webhook: missing or forged signature -> 401, nothing credited", async () => {
  for (const headers of [{}, { "x-webhook-timestamp": "1", "x-webhook-signature": sign("1", evt, "wrong-secret") }]) {
    const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } } }); const res = mockRes();
    await webhookHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(whReq(evt, headers), res);
    assert.equal(res.code, 401); assert.equal(sb.calls.rpc.length, 0);
  }
});

test("webhook: valid signature credits the order owner after re-confirming PAID with Cashfree", async () => {
  const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } } }); const res = mockRes();
  await webhookHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(whReq(evt, { "x-webhook-timestamp": "9", "x-webhook-signature": sign("9", evt) }), res);
  assert.equal(res.code, 200);
  assert.deepEqual([sb.calls.rpc[0].name, sb.calls.rpc[0].args.p_user_id, sb.calls.rpc[0].args.p_tokens], ["credit_tokens_for_order", "u-alice", 110]);
});

test("webhook: a validly-signed payload claiming success is ignored if Cashfree says the order is not PAID", async () => {
  const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } } }); const res = mockRes();
  await webhookHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch({ ...PAID, order_status: "ACTIVE" }) })(whReq(evt, { "x-webhook-timestamp": "9", "x-webhook-signature": sign("9", evt) }), res);
  assert.equal(res.code, 200); assert.equal(sb.calls.rpc.length, 0);
});

test("webhook: duplicate delivery is safe (credit RPC is idempotent, handler returns 200)", async () => {
  const sb = fakeSupabase({ payments: { o1: { user_id: "u-alice" } }, rpcResult: { credited: false, balance: 110 } });
  for (let i = 0; i < 2; i++) {
    const res = mockRes();
    await webhookHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch(PAID) })(whReq(evt, { "x-webhook-timestamp": "9", "x-webhook-signature": sign("9", evt) }), res);
    assert.equal(res.code, 200);
  }
});

// ---------------- plan purchases ----------------
const PLAN = { id: "plan-1", price_inr: 99, is_active: true };

test("plan checkout: price comes from the DATABASE; a client-sent amount is ignored; order is bound to the plan", async () => {
  const sb = fakeSupabase({ plans: { "plan-1": PLAN } }); const res = mockRes(); let sent;
  const f = async (_u, init) => { sent = JSON.parse(init.body); return { ok: true, status: 200, json: async () => ({ order_id: sent.order_id, payment_session_id: "s" }) }; };
  await createOrderHandler({ supabase: sb, env: ENV, fetchImpl: f })(req("tok-alice", { planId: "plan-1", amount: 1, customerPhone: "9" }), res);
  assert.equal(res.code, 200);
  assert.equal(sent.order_amount, 99);
  assert.equal(sb.calls.inserts[0].plan_id, "plan-1");
  assert.equal(sb.calls.inserts[0].tokens_purchased, 0);
  assert.equal(sb.calls.inserts[0].amount, 99);
});

test("plan checkout: inactive, unpriced or unknown plans are refused and nothing is recorded", async () => {
  for (const plans of [{ "plan-1": { ...PLAN, is_active: false } }, { "plan-1": { ...PLAN, price_inr: null } }, {}]) {
    const sb = fakeSupabase({ plans }); const res = mockRes();
    await createOrderHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch({}) })(req("tok-alice", { planId: "plan-1", customerPhone: "9" }), res);
    assert.equal(res.code, 400); assert.equal(sb.calls.inserts.length, 0);
  }
});

test("verify: a PAID plan order grants the plan (not tokens), to the token's user, once", async () => {
  const sb = fakeSupabase({ payments: { o9: { user_id: "u-alice", plan_id: "plan-1" } } }); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch({ ...PAID, order_amount: 99 }) })(req("tok-alice", { orderId: "o9", userId: "u-bob" }), res);
  assert.equal(res.code, 200); assert.equal(res.body.plan, true); assert.equal(res.body.tokensAdded, 0);
  assert.deepEqual(sb.calls.rpc.map((r) => r.name), ["grant_plan_for_order"]);
  assert.equal(sb.calls.rpc[0].args.p_user_id, "u-alice");
  assert.equal(sb.calls.rpc[0].args.p_amount, 99);
});

test("verify: duplicate delivery of a plan payment reports alreadyProcessed; another account cannot claim it", async () => {
  const dup = fakeSupabase({ payments: { o9: { user_id: "u-alice", plan_id: "plan-1" } }, grantResult: { granted: false } }); const r1 = mockRes();
  await verifyHandler({ supabase: dup, env: ENV, fetchImpl: cfFetch({ ...PAID, order_amount: 99 }) })(req("tok-alice", { orderId: "o9" }), r1);
  assert.equal(r1.body.alreadyProcessed, true);
  const steal = fakeSupabase({ payments: { o9: { user_id: "u-alice", plan_id: "plan-1" } } }); const r2 = mockRes();
  await verifyHandler({ supabase: steal, env: ENV, fetchImpl: cfFetch({ ...PAID, order_amount: 99 }) })(req("tok-bob", { orderId: "o9" }), r2);
  assert.equal(r2.code, 403); assert.equal(steal.calls.rpc.length, 0);
});

test("verify: an unpaid plan order grants nothing", async () => {
  const sb = fakeSupabase({ payments: { o9: { user_id: "u-alice", plan_id: "plan-1" } } }); const res = mockRes();
  await verifyHandler({ supabase: sb, env: ENV, fetchImpl: cfFetch({ ...PAID, order_status: "ACTIVE" }) })(req("tok-alice", { orderId: "o9" }), res);
  assert.equal(res.code, 400); assert.equal(sb.calls.rpc.length, 0);
});

test("webhook: a signed, Cashfree-confirmed PAID plan order grants the plan; a token order still credits tokens", async () => {
  const plan = fakeSupabase({ payments: { o1: { user_id: "u-alice", plan_id: "plan-1" } } }); const res = mockRes();
  await webhookHandler({ supabase: plan, env: ENV, fetchImpl: cfFetch({ ...PAID, order_amount: 99 }) })(whReq(evt, { "x-webhook-timestamp": "9", "x-webhook-signature": sign("9", evt) }), res);
  assert.equal(res.code, 200);
  assert.deepEqual(plan.calls.rpc.map((r) => r.name), ["grant_plan_for_order"]);
  const tok = fakeSupabase({ payments: { o1: { user_id: "u-alice", plan_id: null } } }); const r2 = mockRes();
  await webhookHandler({ supabase: tok, env: ENV, fetchImpl: cfFetch(PAID) })(whReq(evt, { "x-webhook-timestamp": "9", "x-webhook-signature": sign("9", evt) }), r2);
  assert.deepEqual(tok.calls.rpc.map((r) => r.name), ["credit_tokens_for_order"]);
});
