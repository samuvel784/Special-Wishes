import { supabase as defaultSupabase } from "../../services/supabaseClient.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
// Never returned to anyone: password material and the owner's account id.
const SECRET_FIELDS = ["password", "password_hash", "user_id"];

/**
 * Public, read-only greeting lookup by id. Hardened:
 *  - runs with the service role, so it must NEVER hand out secrets: password, password_hash and user_id are stripped;
 *  - password-protected greetings are refused here (they can only be opened through the shared link, where the
 *    server verifies the password), otherwise this endpoint would bypass the password entirely;
 *  - a GET must not change data: it previously DELETED expired greetings. Expiry cleanup belongs to the
 *    scheduled cleanup job, so an expired greeting now just returns 410.
 */
export function greetingByIdHandler({ supabase = defaultSupabase } = {}) {
  return async function handler(req, res) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") return res.status(200).end();
    if (req.method !== "GET") return res.status(405).json({ success: false, message: "Method Not Allowed" });

    try {
      const { id } = req.query;
      if (!id) return res.status(400).json({ success: false, message: "Greeting ID is required" });
      if (!UUID.test(id)) return res.status(400).json({ success: false, message: "Invalid greeting ID format" });

      const { data, error } = await supabase.from("greetings").select("*").eq("id", id).maybeSingle();
      if (error) {
        console.error("Supabase error:", error.code);
        return res.status(500).json({ success: false, message: "Database error" });
      }
      if (!data || data.is_active === false) return res.status(404).json({ success: false, message: "Greeting not found" });

      if (data.expires_at) {
        const t = new Date(data.expires_at).getTime();
        if (!Number.isNaN(t) && Date.now() >= t) return res.status(410).json({ success: false, message: "Greeting expired" });
      }

      if (data.password_hash || data.password) {
        return res.status(403).json({ success: false, code: "password_required", message: "This greeting is password protected. Open its share link instead." });
      }

      const safe = { ...data };
      for (const f of SECRET_FIELDS) delete safe[f];
      return res.status(200).json({ success: true, data: safe });
    } catch (err) {
      console.error("Get greeting error:", err?.message);
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  };
}

export default greetingByIdHandler();
