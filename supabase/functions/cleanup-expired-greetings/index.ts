import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// Read secrets from cloud environment
const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Missing Supabase environment variables");
}

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Helper: extract storage path from public URL (supports full CDN URLs)
function extractStoragePath(publicUrl: string, bucket: string): string | null {
  try {
    const url = new URL(publicUrl);
    const pathIndex = url.pathname.indexOf(`${bucket}/`);
    if (pathIndex === -1) return null;
    return url.pathname.substring(pathIndex + bucket.length + 1); // +1 for the slash
  } catch (err) {
    console.error("Error parsing URL:", publicUrl, err);
    return null;
  }
}

// Helper: chunk array into smaller batches
function chunkArray<T>(arr: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const now = new Date().toISOString();
    console.log("Starting cleanup at:", now);

    // Fetch expired greetings
    const { data: expiredGreetings, error: fetchError } = await supabase
      .from("greetings")
      .select("*")
      .lt("expires_at", now);

    if (fetchError) throw fetchError;

    if (!expiredGreetings || expiredGreetings.length === 0) {
      console.log("No expired greetings found");
      return new Response(
        JSON.stringify({ message: "No expired greetings found", deleted: 0, filesRemoved: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let deletedCount = 0;
    let filesDeleted = 0;

    console.log(`Found ${expiredGreetings.length} expired greetings`);

    const batches = chunkArray(expiredGreetings, 50);

    for (const batch of batches) {
      for (const greeting of batch) {
        console.log("Processing greeting id:", greeting.id);

        try {
          const imagePaths: string[] = [];

          // Delete images
          if (Array.isArray(greeting.images)) {
            for (const url of greeting.images) {
              const path = extractStoragePath(url, "greeting-images");
              if (path) imagePaths.push(path);
              else console.log("Failed to extract path from image URL:", url);
            }
          }

          if (imagePaths.length > 0) {
            console.log("Deleting images:", imagePaths);
            const { error: storageError } = await supabase.storage.from("greeting-images").remove(imagePaths);
            if (storageError) console.error("Error deleting images:", storageError);
            else filesDeleted += imagePaths.length;
          }

          // Delete music
          if (greeting.music_url) {
            const musicPath = extractStoragePath(greeting.music_url, "greeting-music");
            if (musicPath) {
              console.log("Deleting music:", musicPath);
              const { error: musicError } = await supabase.storage.from("greeting-music").remove([musicPath]);
              if (musicError) console.error("Error deleting music:", musicError);
              else filesDeleted++;
            } else {
              console.log("Failed to extract path from music URL:", greeting.music_url);
            }
          }

          // Delete DB row
          const { error: deleteError } = await supabase.from("greetings").delete().eq("id", greeting.id);
          if (deleteError) console.error("Error deleting DB row:", deleteError);
          else deletedCount++;

        } catch (err) {
          console.error("Unexpected error processing greeting:", greeting.id, err);
        }
      }
    }

    console.log("Cleanup completed:", { deleted: deletedCount, filesRemoved: filesDeleted });

    return new Response(
      JSON.stringify({ message: "Cleanup completed", deleted: deletedCount, filesRemoved: filesDeleted }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Cleanup failed:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});