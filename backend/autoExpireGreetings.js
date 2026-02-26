import supabase from './supabaseClient';

async function autoExpireGreetings() {
  // Get expired greetings
  const { data: expiredGreetings, error } = await supabase
    .from('greetings')
    .select('*')
    .lte('expires_at', new Date().toISOString());

  if (error) return console.error(error);

  for (const greeting of expiredGreetings) {
    // Delete associated files
    if (greeting.images) {
      await supabase.storage.from('greeting-images').remove(greeting.images);
    }
    if (greeting.music_url) {
      await supabase.storage.from('greeting-music').remove([greeting.music_url]);
    }

    // Delete greeting record
    await supabase.from('greetings').delete().eq('id', greeting.id);
  }
}

autoExpireGreetings();
