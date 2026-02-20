import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: "./.env" });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error("ENV CHECK:");
  console.error("SUPABASE_URL =", supabaseUrl);
  console.error("SUPABASE_SERVICE_ROLE_KEY =", supabaseServiceKey);
  throw new Error("Supabase environment variables missing");
}

export const supabase = createClient(
  supabaseUrl,
  supabaseServiceKey,
  {
    auth: { persistSession: false }
  }
);
