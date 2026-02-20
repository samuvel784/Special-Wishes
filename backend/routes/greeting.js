import express from "express";
import { supabase } from "../services/supabaseClient.js";

const router = express.Router();

/**
 * CREATE GREETING
 * POST /api/greeting/create
 */
router.post("/create", async (req, res) => {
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

    res.json({ id: data.id });
  } catch (err) {
    console.error("Create greeting error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * GET GREETING
 * GET /api/greeting/:id
 */
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from("greetings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error || !data) {
      return res.status(404).json({ error: "Not found" });
    }

    // Check expiry
    if (Date.now() >= new Date(data.expiry).getTime()) {
      // Auto delete expired greeting
      await supabase.from("greetings").delete().eq("id", id);
      return res.status(410).json({ error: "Expired" });
    }

    res.json(data);
  } catch (err) {
    console.error("Get greeting error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
