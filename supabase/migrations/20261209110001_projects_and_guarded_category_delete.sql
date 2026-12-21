CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories (id) ON DELETE CASCADE,
  title text NOT NULL CHECK (btrim(title) <> ''),
  youtube_url text NOT NULL,
  youtube_video_id text NOT NULL,
  description text,
  contribution text,
  year integer CHECK (year IS NULL OR year BETWEEN 1000 AND 9999),
  credits text,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  publication_status text NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT projects_youtube_video_id_is_valid CHECK (youtube_video_id ~ '^[A-Za-z0-9_-]{11}$'),
  CONSTRAINT projects_youtube_url_is_canonical CHECK (
    youtube_url = 'https://www.youtube.com/watch?v=' || youtube_video_id
  )
);

CREATE INDEX projects_category_order_idx
  ON public.projects (category_id, display_order, created_at, id);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER projects_set_updated_at
BEFORE UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

REVOKE ALL ON TABLE public.projects FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.projects TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.projects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.projects TO service_role;

CREATE POLICY projects_public_read
ON public.projects FOR SELECT TO anon, authenticated
USING (
  publication_status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.public_categories AS category
    WHERE category.id = projects.category_id
  )
);

CREATE POLICY projects_admin_read
ON public.projects FOR SELECT TO authenticated
USING ((SELECT private.is_active_admin()));

CREATE POLICY projects_admin_insert
ON public.projects FOR INSERT TO authenticated
WITH CHECK ((SELECT private.is_active_admin()));

CREATE POLICY projects_admin_update
ON public.projects FOR UPDATE TO authenticated
USING ((SELECT private.is_active_admin()))
WITH CHECK ((SELECT private.is_active_admin()));

CREATE POLICY projects_admin_delete
ON public.projects FOR DELETE TO authenticated
USING ((SELECT private.is_active_admin()));

CREATE OR REPLACE FUNCTION private.delete_category_confirmed(
  p_category_id uuid,
  p_confirmation text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth
AS $$
DECLARE
  deleted_slug text;
BEGIN
  IF NOT private.is_active_admin() THEN
    RAISE EXCEPTION 'Active administrator access is required.' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.categories
  WHERE id = p_category_id
    AND name = p_confirmation
  RETURNING slug INTO deleted_slug;

  IF deleted_slug IS NULL THEN
    RAISE EXCEPTION 'Category was not found or its name did not match.' USING ERRCODE = 'P0002';
  END IF;

  RETURN deleted_slug;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_category(
  p_category_id uuid,
  p_confirmation text
)
RETURNS text
LANGUAGE sql
SET search_path = pg_catalog, public, private
AS $$
  SELECT private.delete_category_confirmed(p_category_id, p_confirmation);
$$;

REVOKE DELETE ON public.categories FROM authenticated;
DROP POLICY IF EXISTS categories_admin_delete ON public.categories;

REVOKE ALL ON FUNCTION private.delete_category_confirmed(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_category(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_category(uuid, text) TO authenticated;
