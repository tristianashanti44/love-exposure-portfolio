CREATE TABLE public.about_content (
  stage text PRIMARY KEY CHECK (stage IN ('draft', 'published')),
  profile jsonb NOT NULL CHECK (jsonb_typeof(profile) = 'object'),
  portrait_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT
);
CREATE INDEX about_portrait_media_idx ON public.about_content (portrait_media_id);

ALTER TABLE public.about_content ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.about_content FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.about_content TO anon, authenticated;
GRANT INSERT, UPDATE ON public.about_content TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.about_content TO service_role;
CREATE POLICY about_public_read ON public.about_content FOR SELECT TO anon, authenticated
  USING (stage = 'published');
CREATE POLICY about_admin_manage ON public.about_content FOR ALL TO authenticated
  USING ((SELECT private.is_active_admin())) WITH CHECK ((SELECT private.is_active_admin()));

INSERT INTO public.about_content (stage, profile)
VALUES ('published', '{"name":"Tristian Banguilan (Ashanti)","roles":"Production Member · Video Editor","education":"Bachelor of Multimedia Arts","bio":"","email":"banguilantristian@gmail.com","portraitLocal":"","portraitAlt":"","socials":[]}');

CREATE FUNCTION private.validate_about_portrait()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  IF NEW.portrait_media_id IS NOT NULL THEN
    PERFORM 1 FROM public.media_assets
    WHERE id = NEW.portrait_media_id AND lifecycle_state = 'ready' AND mime_type <> 'image/gif'
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'About portrait must be a ready still image' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.validate_about_portrait() FROM PUBLIC;
CREATE TRIGGER validate_about_portrait BEFORE INSERT OR UPDATE ON public.about_content
  FOR EACH ROW EXECUTE FUNCTION private.validate_about_portrait();


CREATE OR REPLACE FUNCTION private.public_media_is_referenced(
  p_bucket_id text,
  p_object_path text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.media_assets AS m
    WHERE m.bucket_id = p_bucket_id
      AND m.object_path = p_object_path
      AND m.lifecycle_state = 'ready'
      AND (
        EXISTS (
          SELECT 1
          FROM public.homepage_settings AS h
          WHERE h.hero_visible
            AND h.hero_media_id = m.id
        )
        OR EXISTS (SELECT 1 FROM public.about_content WHERE stage = 'published' AND portrait_media_id = m.id)
        OR EXISTS (
          SELECT 1
          FROM public.categories AS c
          WHERE c.publication_status = 'published'
            AND (c.thumbnail_media_id = m.id OR c.rollover_media_id = m.id OR c.background_media_id = m.id)
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.reserve_media_cleanup(p_media_id uuid)
RETURNS void
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  current_state text;
  referenced boolean;
BEGIN
  SELECT lifecycle_state INTO current_state
  FROM public.media_assets
  WHERE id = p_media_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;
  SELECT EXISTS (
    SELECT 1 FROM public.homepage_settings WHERE hero_media_id = p_media_id
    UNION ALL
    SELECT 1 FROM public.categories WHERE thumbnail_media_id = p_media_id OR rollover_media_id = p_media_id OR background_media_id = p_media_id
    UNION ALL
    SELECT 1 FROM public.about_content WHERE portrait_media_id = p_media_id
  ) INTO referenced;
  IF referenced THEN
    RAISE EXCEPTION 'Media upload is still referenced' USING ERRCODE = '23503';
  END IF;
  IF current_state = 'cleanup_pending' THEN
    RETURN;
  END IF;
  IF current_state NOT IN ('uploading', 'ready', 'failed') THEN
    RAISE EXCEPTION 'Media upload cannot be cleaned up from its current state' USING ERRCODE = '22023';
  END IF;
  PERFORM set_config('portfolio.media_transition', 'reserve_cleanup', true);
  UPDATE public.media_assets SET lifecycle_state = 'cleanup_pending' WHERE id = p_media_id;
END;
$$;

CREATE OR REPLACE VIEW public.public_media_assets AS
SELECT DISTINCT
  m.id,
  m.mime_type,
  m.width,
  m.height,
  m.alt_text
FROM public.media_assets AS m
WHERE m.lifecycle_state = 'ready'
  AND (
    EXISTS (
      SELECT 1 FROM public.homepage_settings AS h
      WHERE h.hero_visible AND h.hero_media_id = m.id
    )
    OR EXISTS (SELECT 1 FROM public.about_content WHERE stage = 'published' AND portrait_media_id = m.id)
    OR EXISTS (
      SELECT 1 FROM public.categories AS c
      WHERE c.publication_status = 'published'
        AND (c.thumbnail_media_id = m.id OR c.rollover_media_id = m.id OR c.background_media_id = m.id)
    )
  );
