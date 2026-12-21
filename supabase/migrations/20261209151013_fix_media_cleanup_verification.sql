CREATE OR REPLACE FUNCTION public.finish_media_cleanup(
  p_media_id uuid,
  p_storage_deleted boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, private, auth
AS $$
DECLARE
  current_state text;
BEGIN
  IF NOT private.is_active_admin() THEN
    RAISE EXCEPTION 'Active administrator access is required.' USING ERRCODE = '42501';
  END IF;

  SELECT lifecycle_state INTO current_state
  FROM public.media_assets
  WHERE id = p_media_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  IF current_state NOT IN ('cleanup_pending', 'failed') THEN
    RAISE EXCEPTION 'Media upload is not pending cleanup' USING ERRCODE = '22023';
  END IF;
  IF p_storage_deleted THEN
    IF EXISTS (
      SELECT 1
      FROM storage.objects AS object_row
      JOIN public.media_assets AS m ON m.bucket_id = object_row.bucket_id AND m.object_path = object_row.name
      WHERE m.id = p_media_id
    ) THEN
      RAISE EXCEPTION 'Storage object must be deleted before cleanup can finish' USING ERRCODE = '23514';
    END IF;
    PERFORM set_config('portfolio.media_delete', 'cleanup', true);
    DELETE FROM public.media_assets WHERE id = p_media_id;
  ELSE
    PERFORM set_config('portfolio.media_transition', 'finish_cleanup_failed', true);
    UPDATE public.media_assets SET lifecycle_state = 'failed' WHERE id = p_media_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.finish_media_cleanup(uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_media_cleanup(uuid, boolean) TO authenticated;
