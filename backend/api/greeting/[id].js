import { supabase } from "../../services/supabaseClient.js";

module.exports = async function handler(req, res) {
  // =========================
  // CORS
  // =========================
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method Not Allowed",
    });
  }

  try {
    const { id } = req.query;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Greeting ID is required",
      });
    }

    // Optional: UUID validation (recommended)
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

    if (!uuidRegex.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid greeting ID format",
      });
    }

    const { data, error } = await supabase
      .from("greetings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("Supabase error:", error);
      return res.status(500).json({
        success: false,
        message: "Database error",
      });
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: "Greeting not found",
      });
    }

    // =========================
    // Expiry Check (FIXED COLUMN NAME)
    // =========================
    if (data.expires_at) {
      const expiryTime = new Date(data.expires_at).getTime();
      const now = Date.now();

      if (!isNaN(expiryTime) && now >= expiryTime) {
        await supabase
          .from("greetings")
          .delete()
          .eq("id", id);

        return res.status(410).json({
          success: false,
          message: "Greeting expired",
        });
      }
    }

    return res.status(200).json({
      success: true,
      data,
    });

  } catch (err) {
    console.error("Get greeting error:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}