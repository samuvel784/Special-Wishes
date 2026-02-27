import { supabase } from "../../services/supabaseClient.js";

export default async function handler(req, res) {
  // ✅ CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const { id } = req.query;

    const { data, error } = await supabase
      .from("greetings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return res.status(404).json({ error: "Not found" });
    }

    // Expiry check
    if (Date.now() >= new Date(data.expiry).getTime()) {
      await supabase.from("greetings").delete().eq("id", id);
      return res.status(410).json({ error: "Expired" });
    }

    return res.status(200).json(data);

  } catch (err) {
    console.error("Get greeting error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}