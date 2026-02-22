import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !serviceKey) {
  throw new Error("Missing Supabase environment variables");
}

const supabase = createClient(supabaseUrl, serviceKey);

// Extract storage path correctly and decode it
function extractPath(url: string, bucket: string): string | null {
  try {
    const marker = `/public/${bucket}/`;
    const parts = url.split(marker);
    if (parts.length < 2) return null;

    return decodeURIComponent(parts[1]); // VERY IMPORTANT
  } catch {
    return null;
  }
}

async function main() {
  console.log("🔍 Starting cleanup...");

  const now = new Date().toISOString();

  const { data: expired, error } = await supabase
    .from("greetings")
    .select("*")
    .lt("expires_at", now);

  if (error) {
    console.error("Error fetching expired greetings:", error);
    return;
  }

  if (!expired || expired.length === 0) {
    console.log("No expired greetings found.");
    return;
  }

  let deletedRows = 0;
  let deletedFiles = 0;

  for (const greeting of expired) {
    const imagePaths: string[] = [];
    const musicPaths: string[] = [];

    // Collect image paths
    if (Array.isArray(greeting.images)) {
      for (const url of greeting.images) {
        const path = extractPath(url, "greeting-images");
        if (path) imagePaths.push(path);
      }
    }

    // Collect music path
    if (greeting.music_url) {
      const musicPath = extractPath(
        greeting.music_url,
        "greeting-music"
      );
      if (musicPath) musicPaths.push(musicPath);
    }

    // Delete images
    if (imagePaths.length > 0) {
      const { error: imgError } = await supabase
        .storage
        .from("greeting-images")
        .remove(imagePaths);

      if (!imgError) deletedFiles += imagePaths.length;
      else console.error("Image delete error:", imgError);
    }

    // Delete music
    if (musicPaths.length > 0) {
      const { error: musicError } = await supabase
        .storage
        .from("greeting-music")
        .remove(musicPaths);

      if (!musicError) deletedFiles += musicPaths.length;
      else console.error("Music delete error:", musicError);
    }

    // Delete DB row
    const { error: deleteError } = await supabase
      .from("greetings")
      .delete()
      .eq("id", greeting.id);

    if (!deleteError) deletedRows++;
    else console.error("Row delete error:", deleteError);
  }

  console.log("✅ Cleanup finished.");
  console.log(`Deleted rows: ${deletedRows}`);
  console.log(`Deleted files: ${deletedFiles}`);
}

await main();