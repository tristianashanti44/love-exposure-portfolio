BEGIN;

SELECT no_plan();

SELECT has_table('public', 'admin_profiles', 'admin allowlist table exists');
SELECT has_table('public', 'homepage_settings', 'homepage singleton table exists');
SELECT has_table('public', 'categories', 'categories table exists');
SELECT has_table('public', 'media_assets', 'media inventory table exists');
SELECT has_table('public', 'projects', 'projects table exists');
SELECT has_view('public', 'public_homepage', 'public homepage projection exists');
SELECT has_view('public', 'public_categories', 'public categories projection exists');
SELECT has_view('public', 'public_media_assets', 'public media projection exists');
SELECT has_function('public', 'move_category', ARRAY['uuid', 'text'], 'move_category has the app contract');
SELECT has_function('public', 'append_category', ARRAY['text', 'text', 'text', 'text', 'text', 'text', 'uuid', 'text', 'uuid'], 'append_category has the atomic append contract');
SELECT has_function('public', 'delete_category', ARRAY['uuid', 'text'], 'delete_category has the guarded app contract');
SELECT has_function('public', 'finalize_media_upload', ARRAY['uuid', 'integer', 'integer'], 'finalize_media_upload has the app contract');
SELECT has_function('public', 'reserve_media_cleanup', ARRAY['uuid'], 'reserve_media_cleanup has the app contract');
SELECT has_function('public', 'finish_media_cleanup', ARRAY['uuid', 'boolean'], 'finish_media_cleanup has the app contract');

SELECT is((SELECT count(*) FROM public.homepage_settings), 1::bigint, 'homepage has exactly one seeded row');
SELECT is((SELECT title FROM public.homepage_settings WHERE id = 1), 'Love Exposure', 'homepage defaults to Love Exposure');
SELECT is((SELECT works_heading FROM public.homepage_settings WHERE id = 1), 'Works', 'homepage defaults to Works');
SELECT ok((SELECT hero_visible AND works_visible FROM public.homepage_settings WHERE id = 1), 'homepage sections default to visible');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.admin_profiles'::regclass), 'admin profiles uses RLS');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.homepage_settings'::regclass), 'homepage settings uses RLS');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.categories'::regclass), 'categories uses RLS');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.media_assets'::regclass), 'media inventory uses RLS');
SELECT ok((SELECT relrowsecurity FROM pg_class WHERE oid = 'public.projects'::regclass), 'projects use RLS');
SELECT ok((SELECT confdeltype = 'c'
  FROM pg_constraint
  WHERE conrelid = 'public.projects'::regclass
    AND contype = 'f'
    AND conname = 'projects_category_id_fkey'), 'project deletion cascades only project rows');

INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000101', 'authenticated', 'authenticated', 'active@example.test', 'not-a-password', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000102', 'authenticated', 'authenticated', 'inactive@example.test', 'not-a-password', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000103', 'authenticated', 'authenticated', 'member@example.test', 'not-a-password', now(), now(), now());

INSERT INTO public.admin_profiles (user_id, display_name, active)
VALUES
  ('00000000-0000-0000-0000-000000000101', 'Active Admin', true),
  ('00000000-0000-0000-0000-000000000102', 'Inactive Admin', false);

INSERT INTO public.media_assets (id, bucket_id, object_path, original_filename, mime_type, byte_size, lifecycle_state, created_by)
VALUES
  ('00000000-0000-0000-0000-000000000201', 'portfolio-assets', '00000000-0000-0000-0000-000000000201', 'cover.jpg', 'image/jpeg', 4, 'ready', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000202', 'portfolio-animations', '00000000-0000-0000-0000-000000000202', 'rollover.gif', 'image/gif', 4, 'ready', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000203', 'portfolio-assets', '00000000-0000-0000-0000-000000000203', 'pending.jpg', 'image/jpeg', 4, 'uploading', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000204', 'portfolio-assets', '00000000-0000-0000-0000-000000000204', 'cleanup.jpg', 'image/jpeg', 4, 'ready', '00000000-0000-0000-0000-000000000101'),
  ('00000000-0000-0000-0000-000000000205', 'portfolio-assets', '00000000-0000-0000-0000-000000000205', 'storage-cleanup.jpg', 'image/jpeg', 4, 'ready', '00000000-0000-0000-0000-000000000101');

SET LOCAL ROLE anon;
SELECT lives_ok($$SELECT title, works_heading FROM public.public_homepage$$, 'anonymous can read the narrow homepage projection');
SELECT is((SELECT count(*) FROM public.public_categories), 0::bigint, 'anonymous sees no categories before publication');
SELECT throws_ok($$SELECT count(*) FROM public.categories$$, '42501', NULL, 'anonymous cannot read raw categories');
SELECT throws_ok($$INSERT INTO storage.objects (bucket_id, name, metadata) VALUES ('portfolio-assets', 'anon.jpg', '{}'::jsonb)$$, '42501', NULL, 'anonymous cannot upload storage objects');
SELECT is((SELECT count(*) FROM storage.objects), 0::bigint, 'anonymous cannot list storage objects');
SET LOCAL ROLE postgres;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000103', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000103","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT is((SELECT count(*) FROM public.categories), 0::bigint, 'authenticated non-admin cannot read categories');
SELECT is((SELECT count(*) FROM public.homepage_settings), 0::bigint, 'authenticated non-admin cannot read homepage settings');
SELECT throws_ok($$INSERT INTO public.admin_profiles (user_id, display_name, active) VALUES ('00000000-0000-0000-0000-000000000103', 'Self provisioned', true)$$, '42501', NULL, 'authenticated non-admin cannot self-provision');
SET LOCAL ROLE postgres;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000102', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000102","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT is((SELECT count(*) FROM public.categories), 0::bigint, 'inactive admin with a session cannot read categories');
SELECT is((SELECT count(*) FROM public.homepage_settings), 0::bigint, 'inactive admin with a session cannot read homepage settings');
SELECT is((SELECT count(*) FROM public.projects), 0::bigint, 'inactive admin with a session cannot read projects');
SELECT throws_ok($$INSERT INTO public.projects (category_id, title, youtube_url, youtube_video_id) VALUES ('00000000-0000-0000-0000-000000000999', 'Inactive project', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ')$$, '42501', NULL, 'inactive admin cannot write projects');
SELECT throws_ok($$SELECT public.delete_category('00000000-0000-0000-0000-000000000999', 'Unknown')$$, '42501', NULL, 'inactive admin cannot call guarded category deletion');
SET LOCAL ROLE postgres;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000101', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000101","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT is((SELECT count(*) FROM public.categories), 0::bigint, 'active admin starts with no categories');
SELECT is((SELECT count(*) FROM public.media_assets), 4::bigint, 'active admin can read media inventory');
SELECT is((SELECT count(*) FROM public.homepage_settings), 1::bigint, 'active admin can read homepage settings');
SELECT throws_ok($$INSERT INTO public.admin_profiles (user_id, display_name, active) VALUES ('00000000-0000-0000-0000-000000000103', 'Self provisioned', true)$$, '42501', NULL, 'active admin cannot modify the allowlist');

SELECT public.append_category('First', 'first', NULL, NULL, 'draft', '/portfolio-assets/first.jpg', NULL, NULL, NULL);
SELECT is((SELECT count(*) FROM public.categories WHERE slug = 'first'), 1::bigint, 'append inserts a category');
SELECT is((SELECT display_order FROM public.categories WHERE slug = 'first'), 1, 'append starts display order at one');
SELECT throws_ok($$SELECT public.append_category('Duplicate', 'first', NULL, NULL, 'draft', NULL, NULL, NULL, NULL)$$, '23505', NULL, 'duplicate slugs are rejected');
SELECT throws_ok($$SELECT public.append_category('Unknown upload', 'unknown-upload', NULL, NULL, 'draft', NULL, '00000000-0000-0000-0000-000000000299', NULL, NULL)$$, '23503', NULL, 'unknown upload references are rejected');
SELECT throws_ok($$SELECT public.append_category('GIF cover', 'gif-cover', NULL, NULL, 'published', NULL, '00000000-0000-0000-0000-000000000202', NULL, NULL)$$, '23514', NULL, 'GIF uploads cannot be used as still covers');
SELECT throws_ok($$SELECT public.append_category('No cover', 'no-cover', NULL, NULL, 'published', NULL, NULL, NULL, NULL)$$, '23514', NULL, 'published categories require a still cover');
SELECT public.append_category('Second', 'second', NULL, NULL, 'published', NULL, '00000000-0000-0000-0000-000000000201', '/portfolio-assets/rollover.gif', NULL);
SELECT is((SELECT count(*) FROM public.categories WHERE slug = 'second'), 1::bigint, 'append accepts a ready still upload and local rollover');
SELECT public.append_category('Third', 'third', NULL, NULL, 'draft', NULL, NULL, NULL, NULL);
SELECT is((SELECT count(*) FROM public.categories WHERE slug = 'third'), 1::bigint, 'append accepts a draft without a cover');
SELECT is((SELECT string_agg(slug, ',' ORDER BY display_order) FROM public.categories), 'first,second,third', 'category order is deterministic');
SELECT ok(public.move_category((SELECT id FROM public.categories WHERE slug = 'third'), 'up'), 'move up returns true when a neighbor exists');
SELECT is((SELECT string_agg(slug, ',' ORDER BY display_order) FROM public.categories), 'first,third,second', 'move up swaps adjacent categories atomically');
SELECT ok(public.move_category((SELECT id FROM public.categories WHERE slug = 'first'), 'down'), 'move down returns true when a neighbor exists');
SELECT is((SELECT string_agg(slug, ',' ORDER BY display_order) FROM public.categories), 'third,first,second', 'move down keeps a deterministic order');
SELECT ok(NOT public.move_category((SELECT id FROM public.categories WHERE slug = 'third'), 'up'), 'moving the first category up is a no-op');

INSERT INTO public.projects (id, category_id, title, youtube_url, youtube_video_id, description, contribution, year, credits, display_order, publication_status)
VALUES
  ('00000000-0000-0000-0000-000000000301', (SELECT id FROM public.categories WHERE slug = 'first'), 'Draft parent project', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'Hidden by its draft parent.', 'Editing', 2024, 'QA credits', 2, 'published'),
  ('00000000-0000-0000-0000-000000000302', (SELECT id FROM public.categories WHERE slug = 'second'), 'Published project', 'https://www.youtube.com/watch?v=BaW_jenozKc', 'BaW_jenozKc', 'Visible public project.', 'Production', 2023, NULL, 1, 'published'),
  ('00000000-0000-0000-0000-000000000303', (SELECT id FROM public.categories WHERE slug = 'second'), 'Draft project', 'https://www.youtube.com/watch?v=9bZkp7q19f0', '9bZkp7q19f0', NULL, NULL, NULL, NULL, 2, 'draft'),
  ('00000000-0000-0000-0000-000000000304', (SELECT id FROM public.categories WHERE slug = 'third'), 'Draft parent second project', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'aqz-KE-bpKQ', NULL, NULL, NULL, NULL, 1, 'published');
SELECT throws_ok($$INSERT INTO public.projects (category_id, title, youtube_url, youtube_video_id) VALUES ((SELECT id FROM public.categories WHERE slug = 'second'), 'Bad URL', 'https://example.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ')$$, '23514', NULL, 'projects reject non-canonical YouTube URLs');

SET LOCAL ROLE anon;
SELECT is((SELECT count(*) FROM public.projects), 1::bigint, 'anonymous sees only published projects under published categories');
SET LOCAL ROLE postgres;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000103', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000103","role":"authenticated"}', true);
SELECT is((SELECT count(*) FROM public.projects), 1::bigint, 'authenticated non-admin sees the same published project projection');
SELECT throws_ok($$SELECT public.delete_category((SELECT id FROM public.categories WHERE slug = 'second'), 'Second')$$, '42501', NULL, 'authenticated non-admin cannot delete a category');
SET LOCAL ROLE postgres;

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000101', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000101","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok($$DELETE FROM public.categories WHERE slug = 'first'$$, '42501', NULL, 'direct authenticated category deletion cannot bypass confirmation');
SELECT throws_ok($$SELECT public.delete_category((SELECT id FROM public.categories WHERE slug = 'first'), 'Changed name')$$, 'P0002', NULL, 'changed category names do not delete');
SELECT is((SELECT count(*) FROM public.projects WHERE category_id = (SELECT id FROM public.categories WHERE slug = 'first')), 1::bigint, 'failed confirmation preserves projects');
SELECT is(public.delete_category((SELECT id FROM public.categories WHERE slug = 'first'), 'First'), 'first', 'exact category name returns the deleted slug');
SELECT is((SELECT count(*) FROM public.projects WHERE id = '00000000-0000-0000-0000-000000000301'), 0::bigint, 'confirmed category deletion cascades its projects');
SELECT is((SELECT count(*) FROM public.projects), 3::bigint, 'confirmed category deletion preserves other project rows');
SELECT is((SELECT count(*) FROM public.media_assets), 4::bigint, 'confirmed category deletion preserves stored media');
SET LOCAL ROLE postgres;

SELECT throws_ok($$UPDATE public.homepage_settings SET hero_media_id = '00000000-0000-0000-0000-000000000203' WHERE id = 1$$, '23514', 'Homepage media must be ready', 'homepage cannot attach an uploading media row');
SELECT lives_ok($$UPDATE public.homepage_settings SET hero_media_id = '00000000-0000-0000-0000-000000000201', hero_local_path = NULL, hero_visible = false WHERE id = 1$$, 'active admin can save a valid hidden homepage media reference');
SET LOCAL ROLE postgres;

SELECT is((SELECT hero_media_id FROM public.public_homepage), NULL::uuid, 'hidden homepage media is absent from the public projection');
SELECT is((SELECT count(*) FROM public.public_categories), 1::bigint, 'public categories expose published rows only');
SELECT is((SELECT slug FROM public.public_categories), 'second', 'public categories keep the stored order');
SELECT is((SELECT count(*) FROM public.public_media_assets), 1::bigint, 'only the published category media is in the public media projection');

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000101', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000101","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;
SELECT throws_ok($$SELECT public.finalize_media_upload('00000000-0000-0000-0000-000000000203', 20, 10)$$, '23514', NULL, 'finalization rejects an upload with no storage object');
SELECT is((SELECT lifecycle_state FROM public.media_assets WHERE id = '00000000-0000-0000-0000-000000000203'), 'uploading', 'missing-object finalization leaves upload state unchanged');
SELECT lives_ok($$SELECT public.reserve_media_cleanup('00000000-0000-0000-0000-000000000204')$$, 'active admin can reserve unreferenced cleanup');
SELECT is((SELECT lifecycle_state FROM public.media_assets WHERE id = '00000000-0000-0000-0000-000000000204'), 'cleanup_pending', 'cleanup reservation transitions ready to cleanup_pending');
SELECT lives_ok($$SELECT public.finish_media_cleanup('00000000-0000-0000-0000-000000000204', false)$$, 'failed cleanup remains retryable');
SELECT is((SELECT lifecycle_state FROM public.media_assets WHERE id = '00000000-0000-0000-0000-000000000204'), 'failed', 'failed cleanup is marked failed');
SELECT lives_ok($$SELECT public.reserve_media_cleanup('00000000-0000-0000-0000-000000000204')$$, 'failed cleanup can be retried');
SELECT lives_ok($$SELECT public.finish_media_cleanup('00000000-0000-0000-0000-000000000204', true)$$, 'successful cleanup finalization is accepted when storage is absent');
SELECT is((SELECT count(*) FROM public.media_assets WHERE id = '00000000-0000-0000-0000-000000000204'), 0::bigint, 'successful cleanup removes the inventory row');
SET LOCAL ROLE postgres;

INSERT INTO storage.objects (bucket_id, name, owner_id, metadata)
VALUES ('portfolio-assets', '00000000-0000-0000-0000-000000000205', '00000000-0000-0000-0000-000000000101', '{"size":4,"mimetype":"image/jpeg"}'::jsonb);
SET LOCAL ROLE authenticated;
SELECT lives_ok($$SELECT public.reserve_media_cleanup('00000000-0000-0000-0000-000000000205')$$, 'storage-backed cleanup can be reserved');
SELECT throws_ok($$SELECT public.finish_media_cleanup('00000000-0000-0000-0000-000000000205', true)$$, '23514', NULL, 'cleanup refuses to remove metadata while the storage object remains');
SELECT is((SELECT lifecycle_state FROM public.media_assets WHERE id = '00000000-0000-0000-0000-000000000205'), 'cleanup_pending', 'storage-backed cleanup remains pending after a missing object delete');
SET LOCAL ROLE postgres;
DELETE FROM storage.objects WHERE bucket_id = 'portfolio-assets' AND name = '00000000-0000-0000-0000-000000000205';

SELECT ok((SELECT count(*) > 0 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'portfolio admin uploads'), 'storage upload policy exists');
SELECT ok((SELECT count(*) > 0 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'portfolio public downloads'), 'storage public download policy exists');
SELECT ok((SELECT count(*) > 0 FROM storage.buckets WHERE id = 'portfolio-assets' AND public = false AND file_size_limit = 10485760), 'still bucket is private and capped at 10 MiB');
SELECT ok((SELECT count(*) > 0 FROM storage.buckets WHERE id = 'portfolio-animations' AND public = false AND file_size_limit = 10485760), 'animation bucket is private and capped at 10 MiB');

SELECT * FROM finish();
ROLLBACK;
