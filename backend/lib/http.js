// Shared HTTP helpers for the serverless payment endpoints.

/**
 * CORS. These endpoints authenticate with a Bearer token (not cookies), so credentialed CORS is not
 * needed; the previous `Allow-Origin: *` + `Allow-Credentials: true` combination is invalid anyway.
 * Set FRONTEND_ORIGIN (e.g. https://your-site.vercel.app) to lock to your site.
 */
export function setCors(res, env = process.env) {
  res.setHeader("Access-Control-Allow-Origin", env.FRONTEND_ORIGIN || "*");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

export function parseJsonBody(req) {
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return req.body && typeof req.body === "object" ? req.body : {};
}

export function bearerToken(req) {
  const h = req.headers?.authorization || req.headers?.Authorization || "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  return m ? m[1].trim() : null;
}

/** Resolves the caller from their Supabase access token. Never trusts a client-sent user id. */
export async function getAuthedUser(req, supabase) {
  const token = bearerToken(req);
  if (!token) return null;
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) return null;
  return data.user;
}
