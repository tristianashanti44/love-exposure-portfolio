-- Admin account settings: avatar_path column, self-update RLS (restricted to
-- display_name and avatar_path), and private admin-avatars storage bucket.

ALTER TABLE public.admin_profiles
  ADD COLUMN IF NOT EXISTS avatar_path text
  CHECK (
    avatar_path IS NULL
    OR avatar_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$'
  );

GRANT UPDATE (display_name, avatar_path) ON public.admin_profiles TO authenticated;

DROP POLICY IF EXISTS admin_profiles_self_update ON public.admin_profiles;
CREATE POLICY admin_profiles_self_update
ON public.admin_profiles FOR UPDATE TO authenticated
USING (user_id = auth.uid() AND active)
WITH CHECK (user_id = auth.uid() AND active);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'admin-avatars',
  'admin-avatars',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "admin avatars self upload" ON storage.objects;
CREATE POLICY "admin avatars self upload"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  (SELECT private.is_active_admin())
  AND bucket_id = 'admin-avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$'
);

DROP POLICY IF EXISTS "admin avatars self read" ON storage.objects;
CREATE POLICY "admin avatars self read"
ON storage.objects FOR SELECT TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND bucket_id = 'admin-avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
  AND storage.allow_any_operation(ARRAY[
    'storage.object.get_authenticated',
    'storage.object.info_authenticated',
    'object.get_authenticated_info',
    'object.head_authenticated_info'
  ])
);

DROP POLICY IF EXISTS "admin avatars self delete" ON storage.objects;
CREATE POLICY "admin avatars self delete"
ON storage.objects FOR DELETE TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND bucket_id = 'admin-avatars'
  AND (storage.foldername(name))[1] = (SELECT auth.uid()::text)
);
