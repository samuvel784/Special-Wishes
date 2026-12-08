import test from "node:test";
import assert from "node:assert/strict";

process.env.SUPABASE_URL = "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test-not-a-real-key";
const { greetingByIdHandler } = await import("../../backend/api/greeting/[id].js");
const { default: createRetired } = await import("../../backend/api/greeting/create.js");

const ID = "11111111-1111-4111-8111-111111111111";
const fake = (row) => {
  const calls = { deletes: 0 };
  return {
    calls,
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row, error: null }) }) }),
      delete: () => { calls.deletes++; return { eq: async () => ({}) }; },
    }),
  };
};
const res = () => { const r = { code: 200, body: null, headers: {} }; r.setHeader = (k, v) => { r.headers[k] = v; }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; r.end = () => r; return r; };
const call = async (row, id = ID) => { const sb = fake(row); const r = res(); await greetingByIdHandler({ supabase: sb })({ method: "GET", query: { id }, headers: {} }, r); return { r, sb }; };
const base = { id: ID, title: "t", recipient_name: "Alex", messages: ["hi"], user_id: "owner-uuid", is_active: true, expires_at: "2099-01-01T00:00:00Z" };

test("a normal greeting is returned WITHOUT user_id / password fields", async () => {
  const { r } = await call({ ...base, password: null, password_hash: null });
  assert.equal(r.code, 200);
  assert.equal(r.body.data.recipient_name, "Alex");
  for (const k of ["user_id", "password", "password_hash"]) assert.ok(!(k in r.body.data), k);
});

test("a plaintext-password greeting is refused and nothing leaks", async () => {
  const { r } = await call({ ...base, password: "hunter2" });
  assert.equal(r.code, 403);
  assert.equal(r.body.code, "password_required");
  assert.ok(!JSON.stringify(r.body).includes("hunter2") && !("data" in r.body));
});

test("a hashed-password greeting is refused (this endpoint must not bypass the password)", async () => {
  const { r } = await call({ ...base, password_hash: "$2a$10$abcdefghijklmnopqrstuv" });
  assert.equal(r.code, 403);
  assert.ok(!("data" in r.body));
});

test("an expired greeting returns 410 and a GET does NOT delete anything", async () => {
  const { r, sb } = await call({ ...base, expires_at: "2001-01-01T00:00:00Z" });
  assert.equal(r.code, 410);
  assert.equal(sb.calls.deletes, 0);
});

test("inactive / unknown greetings are 404; malformed ids are rejected before any query", async () => {
  assert.equal((await call({ ...base, is_active: false })).r.code, 404);
  assert.equal((await call(null)).r.code, 404);
  assert.equal((await call(base, "not-a-uuid")).r.code, 400);
});

test("the unauthenticated create endpoint is retired (no database access at all)", () => {
  const r = res();
  createRetired({ method: "POST", body: { title: "x", expiry: "2099-01-01" } }, r);
  assert.equal(r.code, 410);
});
