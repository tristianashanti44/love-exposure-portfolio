CREATE FUNCTION public.reorder_categories(p_original uuid[], p_ordered uuid[])
RETURNS boolean
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  current_ids uuid[];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('love-exposure:category-order', 0));

  SELECT array_agg(id ORDER BY display_order, id)
    INTO current_ids
    FROM (SELECT id, display_order FROM public.categories FOR UPDATE) AS locked_categories;

  IF current_ids IS NULL
     OR current_ids IS DISTINCT FROM p_original
     OR coalesce(cardinality(p_ordered), 0) < 2
     OR cardinality(p_ordered) <> cardinality(current_ids)
     OR NOT (p_ordered @> current_ids AND current_ids @> p_ordered) THEN
    RETURN false;
  END IF;

  UPDATE public.categories AS category
  SET display_order = ordering.position::integer
  FROM unnest(p_ordered) WITH ORDINALITY AS ordering(id, position)
  WHERE category.id = ordering.id
    AND category.display_order IS DISTINCT FROM ordering.position;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.reorder_categories(uuid[], uuid[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reorder_categories(uuid[], uuid[]) TO authenticated;
