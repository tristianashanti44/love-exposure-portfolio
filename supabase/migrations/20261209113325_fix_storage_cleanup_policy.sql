-- Storage's operation-aware helpers are needed for private SELECT policies,
-- but DELETE authorization is evaluated directly by the Storage API. Keep the
-- lifecycle guard while allowing an active administrator to delete their own
-- orphaned object or any object whose media row is in cleanup.
DROP POLICY IF EXISTS "portfolio admin cleanup" ON storage.objects;

CREATE POLICY "portfolio admin cleanup"
ON storage.objects FOR DELETE TO authenticated
USING (
  (SELECT private.is_active_admin())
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
