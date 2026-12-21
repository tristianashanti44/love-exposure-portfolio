DROP POLICY IF EXISTS "portfolio public downloads" ON storage.objects;

CREATE POLICY "portfolio public downloads"
ON storage.objects FOR SELECT TO anon, authenticated
USING (
  storage.allow_any_operation(ARRAY[
    'storage.object.get_authenticated',
    'storage.object.info_authenticated',
    'object.get_authenticated_info',
    'object.head_authenticated_info'
  ])
  AND private.public_media_is_referenced(bucket_id, name)
);
