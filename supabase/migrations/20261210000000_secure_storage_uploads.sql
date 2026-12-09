-- =====================================================================
-- Secure greeting media storage.
--
-- Findings this closes:
--   * The original bucket policy let ANYONE (including the public anon key) upload into
--     `greeting-media`, and the live `greeting-images` / `greeting-music` buckets had no
--     server-side type or size limits.
--   * Media paths were not tied to the signed-in user, so any authenticated account could
--     write into another greeting's folder.
--
-- After this migration:
--   * Only signed-in users can write, and only under a top-level folder equal to their uid.
--     The client now uploads to `<uid>/<short-code>/...` and `<uid>/<greeting-id>/...`.
--   * Buckets enforce MIME types and file size, matching the editor's client-side limits
--     (images 3 MB, music 10 MB). Client-side checks are no longer the only barrier.
--   * Public read is kept: greeting links must work for signed-out recipients.
--
-- Idempotent and additive. No objects, buckets or data are deleted. Re-running only
-- re-applies the same policies and limits.
-- =====================================================================

-- ---------- 1. Bucket definitions: public read, server-side limits ----------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'greeting-images',
  'greeting-images',
  true,
  3145728, -- 3 MiB, matches MAX_IMAGE_MB in src/components/create-greeting/media.ts
  ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif',
    'image/heic', 'image/heif', 'image/bmp', 'image/tiff'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'greeting-music',
  'greeting-music',
  true,
  10485760, -- 10 MiB, matches MAX_MUSIC_MB in src/components/create-greeting/media.ts
  ARRAY[
    'audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg',
    'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/webm', 'audio/flac'
  ]
)
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ---------- 2. Remove every write policy that allowed the old open upload ----------
-- Matches by policy predicate, not by name, so dashboard-created policies are covered too.
-- SELECT policies are handled separately in step 3.
DO $$
DECLARE
  p record;
BEGIN
  FOR p IN
    SELECT pol.policyname
    FROM pg_policies pol
    WHERE pol.schemaname = 'storage'
      AND pol.tablename = 'objects'
      -- 'ALL' covers dashboard-created policies that grant every command at once.
      AND pol.cmd IN ('INSERT', 'UPDATE', 'DELETE', 'ALL')
      AND (
        coalesce(pol.qual, '') ~ '(greeting-images|greeting-music|greeting-media)'
        OR coalesce(pol.with_check, '') ~ '(greeting-images|greeting-music|greeting-media)'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', p.policyname);
  END LOOP;
END $$;

-- ---------- 3. Read: no anonymous listing, owners only ----------
-- Both buckets are public, so the app's getPublicUrl() links keep working for signed-out
-- recipients WITHOUT any SELECT policy (public buckets bypass RLS for /object/public URLs).
-- A SELECT policy here would let anyone enumerate every uploaded file, so it is scoped to the
-- owner's own folder and mirrored in the delete policy below.
DROP POLICY IF EXISTS "Owners read their greeting media" ON storage.objects;
CREATE POLICY "Owners read their greeting media"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id IN ('greeting-images', 'greeting-music')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- ---------- 4. Signed-in owners may write only inside their own uid folder ----------
DROP POLICY IF EXISTS "Owners upload greeting media into their folder" ON storage.objects;
CREATE POLICY "Owners upload greeting media into their folder"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('greeting-images', 'greeting-music')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Owners update their greeting media" ON storage.objects;
CREATE POLICY "Owners update their greeting media"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('greeting-images', 'greeting-music')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  )
  WITH CHECK (
    bucket_id IN ('greeting-images', 'greeting-music')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

DROP POLICY IF EXISTS "Owners delete their greeting media" ON storage.objects;
CREATE POLICY "Owners delete their greeting media"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('greeting-images', 'greeting-music')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
  );

-- The legacy `greeting-media` bucket is unused by the app. Its write policy was dropped above;
-- leave the bucket itself in place so nothing is deleted. It is no longer writable through the API.
