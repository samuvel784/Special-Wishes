// make sure this exports your initialized client
import { supabase } from "../services/supabaseClient.js";

export async function cleanupExpired() {
  const { data: expiredGreetings, error } = await supabase
    .from('greetings')
    .select('*')
    .lte('expires_at', new Date().toISOString());

  if (error) return console.error(error);

  for (const greeting of expiredGreetings) {
    // Delete images
    if (greeting.images && Array.isArray(greeting.images)) {
      const { error: imgError } = await supabase.storage
        .from('greeting-images')
        .remove(greeting.images);
      if (imgError) console.error('Error deleting images:', imgError);
    }

    // Delete music
    if (greeting.music_url) {
      const { error: musicError } = await supabase.storage
        .from('greeting-music')
        .remove([greeting.music_url]);
      if (musicError) console.error('Error deleting music:', musicError);
    }

    // Delete greeting record
    await supabase.from('greetings').delete().eq('id', greeting.id);
  }
}
