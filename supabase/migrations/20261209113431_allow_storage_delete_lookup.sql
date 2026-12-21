-- The Storage delete route first looks up the object under SELECT RLS. Keep
-- that lookup scoped to the delete operation so it does not make cleanup
-- objects generally readable.
CREATE POLICY "portfolio admin cleanup lookup"
ON storage.objects FOR SELECT TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND storage.allow_any_operation(ARRAY['object.delete', 'storage.object.delete'])
  AND bucket_id IN ('portfolio-assets', 'portfolio-animations')
  AND (
    owner_id = (SELECT auth.uid()::text)
    OR EXISTS (
      SELECT 1
      FROM public.media_assets AS m
      WHERE m.bucket_id = storage.objects.bucket_id
        AND m.object_path = storage.objects.name
        AND m.lifecycle_state IN ('cleanup_pending', 'failed')
    )
  )
);
