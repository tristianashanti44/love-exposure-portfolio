ALTER TABLE public.categories
  ADD COLUMN background_local_path text,
  ADD COLUMN background_media_id uuid REFERENCES public.media_assets(id) ON DELETE RESTRICT,
  ADD CONSTRAINT category_background_one_source CHECK (NOT (background_local_path IS NOT NULL AND background_media_id IS NOT NULL)),
  ADD CONSTRAINT category_background_local_path CHECK (background_local_path IS NULL OR background_local_path ~ '^/portfolio-assets/[^/]+[.]gif$');
CREATE INDEX categories_background_media_idx ON public.categories(background_media_id);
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
        OR EXISTS (
          SELECT 1
          FROM public.categories AS c
          WHERE c.publication_status = 'published'
            AND (c.thumbnail_media_id = m.id OR c.rollover_media_id = m.id OR c.background_media_id = m.id)
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION private.validate_portfolio_media_reference()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  asset public.media_assets;
  transition text;
  object_mime text;
  object_size bigint;
BEGIN
  IF TG_TABLE_NAME = 'media_assets' THEN
    IF TG_OP = 'DELETE' THEN
      IF EXISTS (
        SELECT 1
        FROM storage.objects AS object_row
        WHERE object_row.bucket_id = OLD.bucket_id
          AND object_row.name = OLD.object_path
      ) AND current_setting('portfolio.media_delete', true) IS DISTINCT FROM 'cleanup' THEN
        RAISE EXCEPTION 'Storage object must be deleted through the Storage API before media removal' USING ERRCODE = '23514';
      END IF;
      RETURN OLD;
    END IF;

    IF OLD.lifecycle_state = 'ready' AND (
      NEW.bucket_id IS DISTINCT FROM OLD.bucket_id
      OR NEW.object_path IS DISTINCT FROM OLD.object_path
      OR NEW.mime_type IS DISTINCT FROM OLD.mime_type
      OR NEW.byte_size IS DISTINCT FROM OLD.byte_size
      OR NEW.created_by IS DISTINCT FROM OLD.created_by
    ) THEN
      RAISE EXCEPTION 'Validated media bytes cannot be changed' USING ERRCODE = '23514';
    END IF;

    IF TG_OP = 'UPDATE' AND NEW.lifecycle_state IS DISTINCT FROM OLD.lifecycle_state THEN
      transition := current_setting('portfolio.media_transition', true);
      IF transition IS NULL OR transition NOT IN ('finalize', 'reserve_cleanup', 'finish_cleanup_failed') THEN
        RAISE EXCEPTION 'Media lifecycle changes must use an approved transition' USING ERRCODE = '42501';
      END IF;
      IF OLD.lifecycle_state = 'ready' AND NEW.lifecycle_state = 'failed' THEN
        RAISE EXCEPTION 'Ready media must be reserved before cleanup' USING ERRCODE = '23514';
      END IF;
      IF transition = 'finalize' AND OLD.lifecycle_state = 'uploading' AND NEW.lifecycle_state = 'ready' THEN
        SELECT metadata ->> 'mimetype', NULLIF(metadata ->> 'size', '')::bigint
          INTO object_mime, object_size
          FROM storage.objects AS object_row
          WHERE object_row.bucket_id = NEW.bucket_id
            AND object_row.name = NEW.object_path
          ORDER BY object_row.created_at DESC
          LIMIT 1;
        IF object_mime IS NULL OR object_size IS NULL THEN
          RAISE EXCEPTION 'Storage object metadata is missing for media finalization' USING ERRCODE = '23514';
        END IF;
        IF object_mime <> NEW.mime_type OR object_size <> NEW.byte_size THEN
          RAISE EXCEPTION 'Storage object metadata does not match the reserved media' USING ERRCODE = '23514';
        END IF;
      END IF;
    END IF;
    IF NEW.lifecycle_state IS DISTINCT FROM 'ready'
       AND EXISTS (
         SELECT 1 FROM public.homepage_settings WHERE hero_media_id = NEW.id
         UNION ALL
         SELECT 1 FROM public.categories WHERE thumbnail_media_id = NEW.id OR rollover_media_id = NEW.id OR background_media_id = NEW.id
       ) THEN
      RAISE EXCEPTION 'Referenced media must remain ready' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'homepage_settings' THEN
    IF NEW.hero_media_id IS NOT NULL THEN
      SELECT * INTO asset FROM public.media_assets WHERE id = NEW.hero_media_id FOR SHARE;
      IF asset.lifecycle_state <> 'ready' THEN
        RAISE EXCEPTION 'Homepage media must be ready' USING ERRCODE = '23514';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_TABLE_NAME = 'categories' THEN
    IF NEW.thumbnail_media_id IS NOT NULL THEN
      SELECT * INTO asset FROM public.media_assets WHERE id = NEW.thumbnail_media_id FOR SHARE;
      IF asset.lifecycle_state <> 'ready' OR asset.mime_type = 'image/gif' THEN
        RAISE EXCEPTION 'Category thumbnail media must be a ready still upload' USING ERRCODE = '23514';
      END IF;
    END IF;
    IF NEW.rollover_media_id IS NOT NULL THEN
      SELECT * INTO asset FROM public.media_assets WHERE id = NEW.rollover_media_id FOR SHARE;
      IF asset.lifecycle_state <> 'ready' OR asset.mime_type <> 'image/gif' THEN
        RAISE EXCEPTION 'Category rollover media must be a ready GIF upload' USING ERRCODE = '23514';
      END IF;
    END IF;
    IF NEW.background_media_id IS NOT NULL THEN
      SELECT * INTO asset FROM public.media_assets WHERE id = NEW.background_media_id FOR SHARE;
      IF asset.lifecycle_state <> 'ready' OR asset.mime_type <> 'image/gif' THEN
        RAISE EXCEPTION 'Category background must be a ready GIF upload' USING ERRCODE = '23514';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE VIEW public.public_categories AS
SELECT
  c.id,
  c.name,
  c.slug,
  c.description,
  c.project_url,
  c.thumbnail_local_path,
  c.thumbnail_media_id,
  CASE WHEN c.thumbnail_local_path IS NOT NULL THEN 'still'
    WHEN thumbnail_media.id IS NOT NULL AND thumbnail_media.mime_type = 'image/gif' THEN 'gif'
    WHEN thumbnail_media.id IS NOT NULL THEN 'still' END AS thumbnail_media_kind,
  CASE WHEN c.thumbnail_local_path IS NOT NULL THEN
    CASE
      WHEN lower(c.thumbnail_local_path) LIKE '%.gif' THEN 'image/gif'
      WHEN lower(c.thumbnail_local_path) LIKE '%.png' THEN 'image/png'
      WHEN lower(c.thumbnail_local_path) LIKE '%.webp' THEN 'image/webp'
      ELSE 'image/jpeg'
    END
  ELSE thumbnail_media.mime_type END AS thumbnail_media_mime_type,
  coalesce(thumbnail_media.alt_text, '') AS thumbnail_media_alt_text,
  thumbnail_media.width AS thumbnail_media_width,
  thumbnail_media.height AS thumbnail_media_height,
  c.rollover_local_path,
  c.rollover_media_id,
  CASE WHEN c.rollover_local_path IS NOT NULL THEN
    CASE WHEN lower(c.rollover_local_path) LIKE '%.gif' THEN 'gif' ELSE 'still' END
  WHEN rollover_media.id IS NOT NULL AND rollover_media.mime_type = 'image/gif' THEN 'gif'
  WHEN rollover_media.id IS NOT NULL THEN 'still' END AS rollover_media_kind,
  CASE WHEN c.rollover_local_path IS NOT NULL THEN
    CASE
      WHEN lower(c.rollover_local_path) LIKE '%.gif' THEN 'image/gif'
      WHEN lower(c.rollover_local_path) LIKE '%.png' THEN 'image/png'
      WHEN lower(c.rollover_local_path) LIKE '%.webp' THEN 'image/webp'
      ELSE 'image/jpeg'
    END
  ELSE rollover_media.mime_type END AS rollover_media_mime_type,
  coalesce(rollover_media.alt_text, '') AS rollover_media_alt_text,
  rollover_media.width AS rollover_media_width,
  rollover_media.height AS rollover_media_height,
  c.display_order,
  c.background_local_path,
  c.background_media_id
FROM public.categories AS c
LEFT JOIN public.media_assets AS thumbnail_media
  ON thumbnail_media.id = c.thumbnail_media_id
 AND thumbnail_media.lifecycle_state = 'ready'
LEFT JOIN public.media_assets AS rollover_media
  ON rollover_media.id = c.rollover_media_id
 AND rollover_media.lifecycle_state = 'ready'
WHERE c.publication_status = 'published';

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
    OR EXISTS (
      SELECT 1 FROM public.categories AS c
      WHERE c.publication_status = 'published'
        AND (c.thumbnail_media_id = m.id OR c.rollover_media_id = m.id OR c.background_media_id = m.id)
    )
  );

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

CREATE OR REPLACE FUNCTION public.append_category_with_background(
  p_name text,
  p_slug text,
  p_description text DEFAULT NULL,
  p_project_url text DEFAULT NULL,
  p_publication_status text DEFAULT 'draft',
  p_thumbnail_local_path text DEFAULT NULL,
  p_thumbnail_media_id uuid DEFAULT NULL,
  p_rollover_local_path text DEFAULT NULL,
  p_rollover_media_id uuid DEFAULT NULL,
  p_background_local_path text DEFAULT NULL,
  p_background_media_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  category_id uuid;
BEGIN
  INSERT INTO public.categories (
    name, slug, description, project_url, publication_status,
    thumbnail_local_path, thumbnail_media_id, rollover_local_path, rollover_media_id, background_local_path, background_media_id
  )
  VALUES (
    p_name, p_slug, p_description, p_project_url, p_publication_status,
    p_thumbnail_local_path, p_thumbnail_media_id, p_rollover_local_path, p_rollover_media_id, p_background_local_path, p_background_media_id
  )
  RETURNING id INTO category_id;
  RETURN category_id;
END;
$$;


REVOKE ALL ON FUNCTION public.append_category_with_background(text,text,text,text,text,text,uuid,text,uuid,text,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.append_category_with_background(text,text,text,text,text,text,uuid,text,uuid,text,uuid) TO authenticated;
