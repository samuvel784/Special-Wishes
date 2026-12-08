-- MANUAL STEP. Run ONLY after the app has been deployed with the new migrations and you have confirmed that
-- password-protected greetings open correctly. It permanently removes the legacy plaintext passwords.
-- (Until then they remain in the table but NO API role can read them: column privileges were revoked.)
-- Take a database backup first. This cannot be undone.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.greetings
             WHERE password IS NOT NULL AND btrim(password) <> '' AND password_hash IS NULL) THEN
    RAISE EXCEPTION 'Some passwords have no hash yet. Re-run migration 20260502000000 first.';
  END IF;
END $$;
UPDATE public.greetings SET password = NULL WHERE password IS NOT NULL;
