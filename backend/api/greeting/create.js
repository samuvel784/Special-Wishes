import { supabase } from "../../services/supabaseClient.js";

module.exports = async function handler(req, res) {
  // ✅ CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // ✅ Handle preflight
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  // ✅ Allow only POST
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed",
    });
  }

  try {
    const { title, expiry, files = [] } = req.body;

    // ✅ Validate required fields
    if (!expiry) {
      return res.status(400).json({
        success: false,
        message: "Expiry is required",
      });
    }

    // ✅ Insert into Supabase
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
      .single();

    if (error) {
      console.error("Supabase insert error:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create greeting",
      });
    }

    // ✅ Success response
    return res.status(200).json({
      success: true,
      data,
    });

  } catch (err) {
    console.error("Create greeting error:", err);

    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}