-- Love Exposure content, media lifecycle, public projections, and access rules.
-- The public views intentionally expose only published/visible fields; raw tables stay admin-only.

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;

CREATE TABLE public.admin_profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (btrim(display_name) <> ''),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_id text NOT NULL CHECK (bucket_id IN ('portfolio-assets', 'portfolio-animations')),
  object_path text NOT NULL UNIQUE,
  original_filename text NOT NULL CHECK (btrim(original_filename) <> '' AND length(original_filename) <= 255),
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  byte_size bigint NOT NULL CHECK (byte_size > 0 AND byte_size <= 10485760),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  alt_text text CHECK (alt_text IS NULL OR length(alt_text) <= 500),
  lifecycle_state text NOT NULL DEFAULT 'uploading'
    CHECK (lifecycle_state IN ('uploading', 'ready', 'cleanup_pending', 'failed')),
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT media_assets_object_path_is_id CHECK (object_path = id::text),
  CONSTRAINT media_assets_bucket_matches_mime CHECK (
    (bucket_id = 'portfolio-animations' AND mime_type = 'image/gif')
    OR (bucket_id = 'portfolio-assets' AND mime_type IN ('image/jpeg', 'image/png', 'image/webp'))
  )
);

CREATE TABLE public.homepage_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  title text NOT NULL DEFAULT 'Love Exposure' CHECK (btrim(title) <> ''),
  description text,
  hero_local_path text,
  hero_media_id uuid REFERENCES public.media_assets (id) ON DELETE RESTRICT,
  cta_label text,
  cta_url text,
  hero_visible boolean NOT NULL DEFAULT true,
  works_heading text NOT NULL DEFAULT 'Works' CHECK (btrim(works_heading) <> ''),
  works_visible boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT homepage_hero_has_one_source CHECK (NOT (hero_local_path IS NOT NULL AND hero_media_id IS NOT NULL)),
  CONSTRAINT homepage_hero_local_path_is_curated CHECK (
    hero_local_path IS NULL OR hero_local_path ~ '^/portfolio-assets/[^/]+$'
  ),
  CONSTRAINT homepage_cta_is_paired CHECK ((cta_label IS NULL) = (cta_url IS NULL)),
  CONSTRAINT homepage_cta_url_is_safe CHECK (
    cta_url IS NULL OR cta_url ~* '^(/|https://)[^[:space:]]*$'
  )
);

CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text,
  project_url text CHECK (project_url IS NULL OR project_url ~* '^https://[^[:space:]]+$'),
  thumbnail_local_path text,
  thumbnail_media_id uuid REFERENCES public.media_assets (id) ON DELETE RESTRICT,
  rollover_local_path text,
  rollover_media_id uuid REFERENCES public.media_assets (id) ON DELETE RESTRICT,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order > 0),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT categories_thumbnail_has_one_source CHECK (NOT (thumbnail_local_path IS NOT NULL AND thumbnail_media_id IS NOT NULL)),
  CONSTRAINT categories_rollover_has_one_source CHECK (NOT (rollover_local_path IS NOT NULL AND rollover_media_id IS NOT NULL)),
  CONSTRAINT categories_thumbnail_local_path_is_curated CHECK (
    thumbnail_local_path IS NULL OR thumbnail_local_path ~ '^/portfolio-assets/[^/]+$'
  ),
  CONSTRAINT categories_rollover_local_path_is_curated CHECK (
    rollover_local_path IS NULL OR rollover_local_path ~ '^/portfolio-assets/[^/]+$'
  ),
  CONSTRAINT categories_published_has_thumbnail CHECK (
    publication_status <> 'published'
    OR ((thumbnail_local_path IS NOT NULL) OR (thumbnail_media_id IS NOT NULL))
  )
);

CREATE INDEX categories_public_order_idx
  ON public.categories (display_order, id)
  WHERE publication_status = 'published';
CREATE INDEX categories_media_reference_idx
  ON public.categories (thumbnail_media_id, rollover_media_id);
CREATE INDEX media_assets_state_created_idx
  ON public.media_assets (lifecycle_state, created_at DESC);
CREATE INDEX media_assets_bucket_path_idx
  ON public.media_assets (bucket_id, object_path);

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_profiles_set_updated_at
BEFORE UPDATE ON public.admin_profiles
FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER homepage_settings_set_updated_at
BEFORE UPDATE ON public.homepage_settings
FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER categories_set_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER media_assets_set_updated_at
BEFORE UPDATE ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE OR REPLACE FUNCTION private.set_media_creator()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
BEGIN
  IF NEW.created_by IS NULL AND auth.uid() IS NOT NULL THEN
    NEW.created_by := auth.uid();
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER media_assets_set_creator
BEFORE INSERT ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION private.set_media_creator();

CREATE OR REPLACE FUNCTION private.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_profiles
    WHERE user_id = auth.uid()
      AND active
  );
$$;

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
            AND (c.thumbnail_media_id = m.id OR c.rollover_media_id = m.id)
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
         SELECT 1 FROM public.categories WHERE thumbnail_media_id = NEW.id OR rollover_media_id = NEW.id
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
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER media_assets_validate_reference
BEFORE UPDATE ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION private.validate_portfolio_media_reference();

CREATE TRIGGER media_assets_guard_delete
BEFORE DELETE ON public.media_assets
FOR EACH ROW EXECUTE FUNCTION private.validate_portfolio_media_reference();

CREATE TRIGGER homepage_settings_validate_reference
BEFORE INSERT OR UPDATE ON public.homepage_settings
FOR EACH ROW EXECUTE FUNCTION private.validate_portfolio_media_reference();

CREATE TRIGGER categories_validate_reference
BEFORE INSERT OR UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION private.validate_portfolio_media_reference();

CREATE OR REPLACE FUNCTION private.assign_category_order()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('love-exposure:category-order', 0));
  IF NEW.display_order <= 0 THEN
    SELECT coalesce(max(display_order), 0) + 1
      INTO NEW.display_order
      FROM public.categories;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER categories_assign_order
BEFORE INSERT ON public.categories
FOR EACH ROW EXECUTE FUNCTION private.assign_category_order();

CREATE OR REPLACE VIEW public.public_homepage AS
SELECT
  h.id,
  h.hero_visible,
  CASE WHEN h.hero_visible THEN h.title END AS title,
  CASE WHEN h.hero_visible THEN h.description END AS description,
  CASE WHEN h.hero_visible THEN h.hero_local_path END AS hero_local_path,
  CASE WHEN h.hero_visible THEN h.hero_media_id END AS hero_media_id,
  CASE WHEN h.hero_visible AND h.hero_local_path IS NOT NULL THEN
    CASE WHEN lower(h.hero_local_path) LIKE '%.gif' THEN 'gif' ELSE 'still' END
  WHEN h.hero_visible AND hero_media.id IS NOT NULL THEN
    CASE WHEN hero_media.mime_type = 'image/gif' THEN 'gif' ELSE 'still' END
  END AS hero_media_kind,
  CASE WHEN h.hero_visible AND h.hero_local_path IS NOT NULL THEN
    CASE
      WHEN lower(h.hero_local_path) LIKE '%.gif' THEN 'image/gif'
      WHEN lower(h.hero_local_path) LIKE '%.png' THEN 'image/png'
      WHEN lower(h.hero_local_path) LIKE '%.webp' THEN 'image/webp'
      ELSE 'image/jpeg'
    END
  WHEN h.hero_visible THEN hero_media.mime_type END AS hero_media_mime_type,
  CASE WHEN h.hero_visible THEN coalesce(hero_media.alt_text, '') END AS hero_media_alt_text,
  CASE WHEN h.hero_visible THEN hero_media.width END AS hero_media_width,
  CASE WHEN h.hero_visible THEN hero_media.height END AS hero_media_height,
  CASE WHEN h.hero_visible THEN h.cta_label END AS cta_label,
  CASE WHEN h.hero_visible THEN h.cta_url END AS cta_url,
  h.works_visible,
  CASE WHEN h.works_visible THEN h.works_heading END AS works_heading
FROM public.homepage_settings AS h
LEFT JOIN public.media_assets AS hero_media
  ON hero_media.id = h.hero_media_id
 AND hero_media.lifecycle_state = 'ready'
WHERE h.id = 1;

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
  c.display_order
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
        AND (c.thumbnail_media_id = m.id OR c.rollover_media_id = m.id)
    )
  );

INSERT INTO public.homepage_settings (id, hero_local_path)
VALUES (1, '/portfolio-assets/GoldFishGIF.gif')
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.append_category(
  p_name text,
  p_slug text,
  p_description text DEFAULT NULL,
  p_project_url text DEFAULT NULL,
  p_publication_status text DEFAULT 'draft',
  p_thumbnail_local_path text DEFAULT NULL,
  p_thumbnail_media_id uuid DEFAULT NULL,
  p_rollover_local_path text DEFAULT NULL,
  p_rollover_media_id uuid DEFAULT NULL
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
    thumbnail_local_path, thumbnail_media_id, rollover_local_path, rollover_media_id
  )
  VALUES (
    p_name, p_slug, p_description, p_project_url, p_publication_status,
    p_thumbnail_local_path, p_thumbnail_media_id, p_rollover_local_path, p_rollover_media_id
  )
  RETURNING id INTO category_id;
  RETURN category_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.move_category(
  p_category_id uuid,
  p_direction text
)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  current_order integer;
  neighbor_id uuid;
  neighbor_order integer;
  temporary_order integer;
BEGIN
  IF p_direction NOT IN ('up', 'down') THEN
    RAISE EXCEPTION 'Category direction must be up or down' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('love-exposure:category-order', 0));
  SELECT display_order INTO current_order
  FROM public.categories
  WHERE id = p_category_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  IF p_direction = 'up' THEN
    SELECT id, display_order INTO neighbor_id, neighbor_order
    FROM public.categories
    WHERE display_order < current_order
    ORDER BY display_order DESC, id DESC
    LIMIT 1
    FOR UPDATE;
  ELSE
    SELECT id, display_order INTO neighbor_id, neighbor_order
    FROM public.categories
    WHERE display_order > current_order
    ORDER BY display_order ASC, id ASC
    LIMIT 1
    FOR UPDATE;
  END IF;
  IF neighbor_id IS NULL THEN
    RETURN false;
  END IF;

  SELECT coalesce(max(display_order), 0) + 1 INTO temporary_order FROM public.categories;
  UPDATE public.categories SET display_order = temporary_order WHERE id = p_category_id;
  UPDATE public.categories SET display_order = current_order WHERE id = neighbor_id;
  UPDATE public.categories SET display_order = neighbor_order WHERE id = p_category_id;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.finalize_media_upload(
  p_media_id uuid,
  p_width integer DEFAULT NULL,
  p_height integer DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF p_width IS NOT NULL AND p_width <= 0 THEN
    RAISE EXCEPTION 'Media width must be positive' USING ERRCODE = '22023';
  END IF;
  IF p_height IS NOT NULL AND p_height <= 0 THEN
    RAISE EXCEPTION 'Media height must be positive' USING ERRCODE = '22023';
  END IF;
  PERFORM set_config('portfolio.media_transition', 'finalize', true);
  UPDATE public.media_assets
  SET lifecycle_state = 'ready', width = p_width, height = p_height
  WHERE id = p_media_id
    AND lifecycle_state = 'uploading';
  IF NOT FOUND AND NOT EXISTS (
    SELECT 1 FROM public.media_assets WHERE id = p_media_id AND lifecycle_state = 'ready'
  ) THEN
    RAISE EXCEPTION 'Media upload is not in an uploadable state' USING ERRCODE = '22023';
  END IF;
END;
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
    SELECT 1 FROM public.categories WHERE thumbnail_media_id = p_media_id OR rollover_media_id = p_media_id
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

CREATE OR REPLACE FUNCTION public.finish_media_cleanup(
  p_media_id uuid,
  p_storage_deleted boolean
)
RETURNS void
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
DECLARE
  current_state text;
BEGIN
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

REVOKE ALL ON TABLE public.admin_profiles, public.homepage_settings, public.categories, public.media_assets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_profiles TO authenticated;
GRANT SELECT, UPDATE ON public.homepage_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.admin_profiles TO service_role;
GRANT SELECT, UPDATE ON public.homepage_settings TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.media_assets TO service_role;

CREATE POLICY admin_profiles_self_read
ON public.admin_profiles FOR SELECT TO authenticated
USING (user_id = auth.uid() AND active);

CREATE POLICY homepage_settings_admin_read
ON public.homepage_settings FOR SELECT TO authenticated
USING ((SELECT private.is_active_admin()));
CREATE POLICY homepage_settings_admin_update
ON public.homepage_settings FOR UPDATE TO authenticated
USING ((SELECT private.is_active_admin()))
WITH CHECK ((SELECT private.is_active_admin()));

CREATE POLICY categories_admin_read
ON public.categories FOR SELECT TO authenticated
USING ((SELECT private.is_active_admin()));
CREATE POLICY categories_admin_insert
ON public.categories FOR INSERT TO authenticated
WITH CHECK ((SELECT private.is_active_admin()));
CREATE POLICY categories_admin_update
ON public.categories FOR UPDATE TO authenticated
USING ((SELECT private.is_active_admin()))
WITH CHECK ((SELECT private.is_active_admin()));
CREATE POLICY categories_admin_delete
ON public.categories FOR DELETE TO authenticated
USING ((SELECT private.is_active_admin()));

CREATE POLICY media_assets_admin_read
ON public.media_assets FOR SELECT TO authenticated
USING ((SELECT private.is_active_admin()));
CREATE POLICY media_assets_admin_insert
ON public.media_assets FOR INSERT TO authenticated
WITH CHECK ((SELECT private.is_active_admin()) AND lifecycle_state = 'uploading');
CREATE POLICY media_assets_admin_update
ON public.media_assets FOR UPDATE TO authenticated
USING ((SELECT private.is_active_admin()))
WITH CHECK ((SELECT private.is_active_admin()));
CREATE POLICY media_assets_admin_delete
ON public.media_assets FOR DELETE TO authenticated
USING ((SELECT private.is_active_admin()) AND lifecycle_state IN ('cleanup_pending', 'failed'));

REVOKE ALL ON public.public_homepage, public.public_categories, public.public_media_assets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_homepage, public.public_categories, public.public_media_assets TO anon, authenticated;
GRANT SELECT ON public.public_homepage, public.public_categories, public.public_media_assets TO service_role;

REVOKE ALL ON FUNCTION private.is_active_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.public_media_is_referenced(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_active_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.public_media_is_referenced(text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.append_category(text, text, text, text, text, text, uuid, text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.move_category(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.finalize_media_upload(uuid, integer, integer) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.reserve_media_cleanup(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.finish_media_cleanup(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.append_category(text, text, text, text, text, text, uuid, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.move_category(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_media_upload(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_media_cleanup(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.finish_media_cleanup(uuid, boolean) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('portfolio-assets', 'portfolio-assets', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]),
  ('portfolio-animations', 'portfolio-animations', false, 10485760, ARRAY['image/gif']::text[])
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

GRANT SELECT ON storage.objects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON storage.objects TO authenticated;

CREATE POLICY "portfolio admin uploads"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  (SELECT private.is_active_admin())
  AND bucket_id IN ('portfolio-assets', 'portfolio-animations')
  AND name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'
  AND EXISTS (
    SELECT 1
    FROM public.media_assets AS m
    WHERE m.bucket_id = storage.objects.bucket_id
      AND m.object_path = storage.objects.name
      AND m.lifecycle_state = 'uploading'
      AND m.created_by = auth.uid()
  )
);

CREATE POLICY "portfolio admin downloads"
ON storage.objects FOR SELECT TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND storage.allow_any_operation(ARRAY[
    'storage.object.get_authenticated',
    'storage.object.info_authenticated',
    'object.get_authenticated_info',
    'object.head_authenticated_info'
  ])
  AND EXISTS (
    SELECT 1
    FROM public.media_assets AS m
    WHERE m.bucket_id = storage.objects.bucket_id
      AND m.object_path = storage.objects.name
      AND m.lifecycle_state IN ('uploading', 'ready', 'cleanup_pending', 'failed')
      AND m.created_by = auth.uid()
  )
);

CREATE POLICY "portfolio admin updates"
ON storage.objects FOR UPDATE TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND storage.allow_only_operation('storage.object.upload_update')
  AND EXISTS (
    SELECT 1 FROM public.media_assets AS m
    WHERE m.bucket_id = storage.objects.bucket_id
      AND m.object_path = storage.objects.name
      AND m.lifecycle_state = 'uploading'
      AND m.created_by = auth.uid()
  )
)
WITH CHECK (
  bucket_id IN ('portfolio-assets', 'portfolio-animations')
);

CREATE POLICY "portfolio admin cleanup"
ON storage.objects FOR DELETE TO authenticated
USING (
  (SELECT private.is_active_admin())
  AND storage.allow_any_operation(ARRAY['storage.object.delete', 'storage.object.delete_many'])
  AND EXISTS (
    SELECT 1 FROM public.media_assets AS m
    WHERE m.bucket_id = storage.objects.bucket_id
      AND m.object_path = storage.objects.name
      AND m.lifecycle_state IN ('cleanup_pending', 'failed')
  )
);

CREATE POLICY "portfolio public downloads"
ON storage.objects FOR SELECT TO anon, authenticated
USING (
  storage.allow_only_operation('storage.object.get_authenticated')
  AND private.public_media_is_referenced(bucket_id, name)
);
