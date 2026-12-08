/**
 * DISABLED. This endpoint inserted greetings with the service role and NO authentication or token charge, using
 * columns (`expiry`, `files`) that are not part of the schema. The app creates greetings through the authenticated,
 * atomic `create_greeting` database function instead (charge-on-success, validated, owner-bound).
 *
 * Kept as an explicit 410 (instead of deleted) only because an external client could still be calling it.
 * Remove this file once your Vercel logs show no traffic to /api/greeting/create.
 */
export default function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();
  return res.status(410).json({
    success: false,
    message: "This endpoint has been retired. Greetings are created through the signed-in app.",
  });
}
