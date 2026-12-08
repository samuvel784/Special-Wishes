-- ROLLBACK for 20260502000000 + 20260502000100. Restores the PREVIOUS (insecure) access model so the old
-- frontend works again. Data is untouched. Prefer fixing forward; use this only in an emergency.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.greetings TO anon, authenticated;
GRANT SELECT ON public.greetings TO anon;
DROP POLICY IF EXISTS "Owners can view own greetings"   ON public.greetings;
DROP POLICY IF EXISTS "Owners can update own greetings" ON public.greetings;
DROP POLICY IF EXISTS "Owners can delete own greetings" ON public.greetings;
CREATE POLICY "Anyone can view greetings"   ON public.greetings FOR SELECT USING (true);
CREATE POLICY "Users can update own greetings" ON public.greetings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own greetings" ON public.greetings FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Anyone can create greetings" ON public.greetings FOR INSERT WITH CHECK (true);
DROP FUNCTION IF EXISTS public.create_greeting(jsonb, text, text);
DROP FUNCTION IF EXISTS public.get_public_greeting(text, text);
DROP FUNCTION IF EXISTS public.set_greeting_password(text, text);
-- columns/tables added by the migrations (password_hash, has_password, app_settings, greeting_creations, ...) are
-- intentionally left in place so no data is lost.
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;  -- restores Supabase's default grants
