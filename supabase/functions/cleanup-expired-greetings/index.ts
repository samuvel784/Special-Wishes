import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Read secrets from environment
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables");
}

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Helper: extract storage path from public URL
function extractStoragePath(publicUrl: string, bucket: "greeting-images" | "greeting-music"): string | null {
  try {
    const url = new URL(publicUrl);
    const pathIndex = url.pathname.indexOf(`${bucket}/`);
    if (pathIndex === -1) return null;
    return url.pathname.substring(pathIndex + bucket.length + 1); // +1 for slash
  } catch {
    return null;
  }
}

// Helper: chunk array into smaller batches
function chunkArray<T>(arr: T[], size: number): T[][] {
  const result = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

// Main cleanup function
async function cleanup() {
  const now = new Date().toISOString();

  const { data: expiredGreetings, error: fetchError } = await supabase
    .from("greetings")
    .select("*")
    .lt("expires_at", now);

  if (fetchError) throw fetchError;

  if (!expiredGreetings || expiredGreetings.length === 0) {
    console.log("No expired greetings found");
    return;
  }

  let deletedCount = 0;
  let filesDeleted = 0;

  // Process in batches of 50
  const batches = chunkArray(expiredGreetings, 50);

  for (const batch of batches) {
    for (const greeting of batch) {
      try {
        const imagePaths: string[] = [];

        if (Array.isArray(greeting.images)) {
          for (const url of greeting.images) {
            const path = extractStoragePath(url, "greeting-images");
            if (path) imagePaths.push(path);
          }
        }

        if (imagePaths.length > 0) {
          const { error: storageError } = await supabase.storage.from("greeting-images").remove(imagePaths);
          if (!storageError) filesDeleted += imagePaths.length;
        }

        if (greeting.music_url) {
          const musicPath = extractStoragePath(greeting.music_url, "greeting-music");
          if (musicPath) {
            const { error: musicError } = await supabase.storage.from("greeting-music").remove([musicPath]);
            if (!musicError) filesDeleted++;
          }
        }

        const { error: deleteError } = await supabase.from("greetings").delete().eq("id", greeting.id);
        if (!deleteError) deletedCount++;
      } catch (err) {
        console.error("Error processing greeting:", greeting.id, err);
      }
    }
  }

  console.log(`Cleanup completed. Rows deleted: ${deletedCount}, files removed: ${filesDeleted}`);
}

// Run cleanup immediately
cleanup().catch(err => {
  console.error("Cleanup failed:", err);
  Deno.exit(1);
});