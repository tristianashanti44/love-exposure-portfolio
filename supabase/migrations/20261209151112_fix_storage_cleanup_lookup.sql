DROP POLICY IF EXISTS "portfolio admin cleanup lookup" ON storage.objects;

CREATE POLICY "portfolio admin cleanup lookup"
ON storage.objects FOR SELECT TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND bucket_id IN ('portfolio-assets', 'portfolio-animations')
  AND EXISTS (
    SELECT 1
    FROM public.media_assets AS m
    WHERE m.bucket_id = storage.objects.bucket_id
      AND m.object_path = storage.objects.name
      AND m.lifecycle_state IN ('cleanup_pending', 'failed')
  )
);
