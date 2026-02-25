import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

serve(async (req) => {
  try {
    const body = await req.json()

    const supabase = createClient(
      Deno.env.get("MY_SUPABASE_URL")!,
      Deno.env.get("MY_SERVICE_ROLE_KEY")!
    )

    console.log("Webhook received:", body)

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200 }
    )

  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Invalid payload" }),
      { status: 400 }
    )
  }
})