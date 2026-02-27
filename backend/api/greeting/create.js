import { supabase } from "../../services/supabaseClient.js";

export default async function handler(req, res) {
  // ✅ CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // ✅ Handle preflight
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // ✅ Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  try {
    const { title, expiry, files = [] } = req.body;

    if (!expiry) {
      return res.status(400).json({ error: "expiry required" });
    }

    const { data, error } = await supabase
      .from("greetings")
      .insert([
        {
          title: title || null,
          expiry,
          files,
          created_at: new Date().toISOString(),
        },
      ])
      .select()
      .maybeSingle();

    if (error) {
      console.error("Supabase insert error:", error);
      return res.status(500).json({ error: "Failed to create greeting" });
    }

    return res.status(200).json({ id: data.id });

  } catch (err) {
    console.error("Create greeting error:", err);
    return res.status(500).json({ error: "Server error" });
  }
}