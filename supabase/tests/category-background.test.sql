BEGIN;
CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;
SET LOCAL search_path = public, extensions;
SELECT plan(9);
INSERT INTO public.media_assets (id, bucket_id, object_path, original_filename, mime_type, byte_size, lifecycle_state)
VALUES
 ('10000000-0000-4000-8000-000000000201','portfolio-animations','10000000-0000-4000-8000-000000000201','test.gif','image/gif',4,'ready'),
 ('10000000-0000-4000-8000-000000000202','portfolio-animations','10000000-0000-4000-8000-000000000202','pending.gif','image/gif',4,'uploading'),
 ('10000000-0000-4000-8000-000000000203','portfolio-assets','10000000-0000-4000-8000-000000000203','still.jpg','image/jpeg',4,'ready');
SELECT throws_ok($$INSERT INTO public.categories(name,slug,background_media_id) VALUES ('bad','background-bad','10000000-0000-4000-8000-000000000203')$$,'23514',NULL,'still uploads cannot be backgrounds');
SELECT throws_ok($$INSERT INTO public.categories(name,slug,background_media_id) VALUES ('pending','background-pending','10000000-0000-4000-8000-000000000202')$$,'23514',NULL,'unfinished uploads cannot be backgrounds');
SELECT throws_ok($$INSERT INTO public.categories(name,slug,background_local_path,background_media_id) VALUES ('mixed','background-mixed','/portfolio-assets/FilmsBG.gif','10000000-0000-4000-8000-000000000201')$$,'23514',NULL,'mixed sources rejected');
INSERT INTO public.categories(name,slug,background_media_id) VALUES ('draft','background-draft','10000000-0000-4000-8000-000000000201');
SELECT is((SELECT count(*) FROM public.public_media_assets WHERE id='10000000-0000-4000-8000-000000000201'),0::bigint,'draft background hidden from public view');
SELECT ok(NOT private.public_media_is_referenced('portfolio-animations','10000000-0000-4000-8000-000000000201'),'draft background hidden from storage');
SELECT throws_ok($$SELECT public.reserve_media_cleanup('10000000-0000-4000-8000-000000000201')$$,'23503',NULL,'referenced draft cannot be removed');
UPDATE public.categories SET publication_status='published', thumbnail_local_path='/portfolio-assets/musicVideosThumbnail.jpg' WHERE slug='background-draft';
SELECT is((SELECT count(*) FROM public.public_media_assets WHERE id='10000000-0000-4000-8000-000000000201'),1::bigint,'published background visible');
SELECT ok(private.public_media_is_referenced('portfolio-animations','10000000-0000-4000-8000-000000000201'),'published background accessible from storage');
UPDATE public.categories SET publication_status='draft' WHERE slug='background-draft';
SELECT is((SELECT count(*) FROM public.public_media_assets WHERE id='10000000-0000-4000-8000-000000000201'),0::bigint,'unpublishing removes public visibility');
SELECT * FROM finish();
ROLLBACK;

