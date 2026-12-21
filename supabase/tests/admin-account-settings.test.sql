BEGIN;

SELECT no_plan();

SELECT has_column('public', 'admin_profiles', 'avatar_path', 'admin_profiles has avatar_path column');
SELECT ok(
  EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'admin-avatars'
      AND public = false
      AND file_size_limit = 5242880
  ),
  'private admin-avatars bucket exists with 5 MiB limit'
);

INSERT INTO auth.users (id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'active-settings@example.test', 'not-a-password', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'other-settings@example.test', 'not-a-password', now(), now(), now()),
  ('00000000-0000-4000-8000-000000000103', 'authenticated', 'authenticated', 'inactive-settings@example.test', 'not-a-password', now(), now(), now());

INSERT INTO public.admin_profiles (user_id, display_name, active)
VALUES
  ('00000000-0000-4000-8000-000000000101', 'Active Settings Admin', true),
  ('00000000-0000-4000-8000-000000000102', 'Other Active Admin', true),
  ('00000000-0000-4000-8000-000000000103', 'Inactive Settings Admin', false);

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000101","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$UPDATE public.admin_profiles
    SET display_name = 'Updated Settings Admin',
        avatar_path = '00000000-0000-4000-8000-000000000101/00000000-0000-4000-8000-000000000301.webp'
    WHERE user_id = '00000000-0000-4000-8000-000000000101'$$,
  'active admin can update own display_name and avatar_path'
);

SELECT is(
  (SELECT display_name FROM public.admin_profiles WHERE user_id = '00000000-0000-4000-8000-000000000101'),
  'Updated Settings Admin',
  'display_name update persisted'
);

SELECT throws_ok(
  $$UPDATE public.admin_profiles
    SET avatar_path = '../evil.png'
    WHERE user_id = '00000000-0000-4000-8000-000000000101'$$,
  '23514',
  NULL,
  'invalid avatar_path format is rejected'
);

SELECT throws_ok(
  $$UPDATE public.admin_profiles
    SET active = false
    WHERE user_id = '00000000-0000-4000-8000-000000000101'$$,
  '42501',
  NULL,
  'active admin cannot modify active column'
);

UPDATE public.admin_profiles
SET display_name = 'Tampered Name'
WHERE user_id = '00000000-0000-4000-8000-000000000102';

SET LOCAL ROLE postgres;

SELECT is(
  (SELECT display_name FROM public.admin_profiles WHERE user_id = '00000000-0000-4000-8000-000000000102'),
  'Other Active Admin',
  'active admin cannot update another admin profile'
);

SELECT set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000103', true);
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000103","role":"authenticated"}', true);
SET LOCAL ROLE authenticated;

UPDATE public.admin_profiles
SET display_name = 'Reactivated Name'
WHERE user_id = '00000000-0000-4000-8000-000000000103';

SET LOCAL ROLE postgres;

SELECT is(
  (SELECT display_name FROM public.admin_profiles WHERE user_id = '00000000-0000-4000-8000-000000000103'),
  'Inactive Settings Admin',
  'inactive admin cannot update own profile'
);

SELECT * FROM finish();
ROLLBACK;
