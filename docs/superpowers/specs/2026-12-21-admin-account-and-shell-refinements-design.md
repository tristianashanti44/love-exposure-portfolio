# Admin CMS Shell & Account Settings Refinements — Design

**Date:** 2026-12-21  
**Status:** Proposed (awaiting approval)

## Intent & Why

Make the Love Exposure admin CMS feel complete, branded, and practical for day-to-day administration:

1. Opening the live portfolio from **View Website** should not navigate away from the admin workspace.
2. The admin sidebar should carry a small, restrained Love Exposure mark so the studio workspace connects visually to the portfolio and sign-in screen.
3. `/admin/settings` is currently read-only; administrators need to manage their own profile picture, display name, email address, and password, and view core account details without touching database rows manually.

## Goals, Non-Goals, Anti-Goals

### Goals
- **View Website** opens `/` in a new browser tab with `rel="noopener noreferrer"`.
- Display a small Love Exposure logo (`/portfolio-assets/Logo.png`) beside the brand title in the desktop sidebar and mobile navigation drawer.
- Allow active administrators to upload, replace, and remove their profile picture (PFP), and display that avatar (with an initials fallback) on `/admin/settings`, in the header account trigger, and in the account dropdown menu.
- Allow active administrators to update their display name, request an email change using Supabase's standard confirmation flow (with persistent pending-change status via `user.new_email`), and change their password after verifying their current password.
- Include a compact read-only **Account info** card (access role, email, last sign-in, and Sign Out action) on `/admin/settings`.

### Non-Goals
- Multi-admin user management, inviting new admins, or toggling `admin_profiles.active` from the UI.
- Image cropping UI (center square crop via `sharp` on upload is sufficient).
- Exposing admin avatars publicly or listing them in the portfolio **Media Library**.

### Anti-Goals
- Allowing an authenticated user to escalate privileges or mutate `admin_profiles.active` or another user's profile.
- Breaking existing E2E selectors (e.g., `aria-label="Account: <displayName>"` on the header button, visible current email text on `/admin/settings`).
- Polluting the portfolio `media_assets` table or `portfolio-assets` bucket with admin account avatars.

## Approaches Considered

1. **Approach A (Selected): Dedicated private `admin-avatars` bucket + `admin_profiles.avatar_path` + `/admin/account/avatar` route.**  
   Keeps admin avatars isolated from the portfolio Media Library, lets a Server Action normalize images via `sharp` (256×256 WebP, EXIF stripped), and avoids modifying existing portfolio media lifecycle triggers.
2. **Approach B: Reuse `media_assets` & `portfolio-assets` (`avatar_media_id`).**  
   Rejected because avatars would appear in portfolio Media Library/pickers unless filtered everywhere and would require updating `reserve_media_cleanup` and reference triggers.
3. **Approach C: Store resized base64 data URL directly in `admin_profiles`.**  
   Rejected because it embeds binary image data into every protected layout query and forfeits HTTP caching.

## Detailed Design

### 1. View Website in a New Tab
- **File:** `components/admin/admin-shell.tsx`
- Update the header **View Website** `<Link href="/">` to include `target="_blank"` and `rel="noopener noreferrer"`, with `aria-label="View Website (opens in a new tab)"` and `title="View Website (opens in a new tab)"`.

### 2. Small Love Exposure Logo in Admin Sidebar
- **Files:** `components/admin/admin-shell.tsx`, `components/admin/admin.module.css`
- Render `/portfolio-assets/Logo.png` using `next/image` inside `.brand` (desktop sidebar) and `.drawerHead` (mobile drawer) as a small inline brand mark (`width={38} height={22}` / rendered around `36–40px` wide with `object-fit: contain`) to the left of the **Love Exposure / Studio** text stack.
- Use `alt=""` (decorative, since "Love Exposure" text sits immediately beside it) so screen readers do not repeat the name twice.

### 3. Database & Storage Migration
- **Files:** `supabase/migrations/20261221190000_admin_account_settings.sql`, `supabase/config.toml`, `lib/supabase/database.types.ts`
- **Schema (`public.admin_profiles`):**
  - Add `avatar_path text CHECK (avatar_path IS NULL OR avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$')`.
  - Grant column-restricted self-update to `authenticated`:
    ```sql
    GRANT UPDATE (display_name, avatar_path) ON public.admin_profiles TO authenticated;
    ```
  - Add RLS `UPDATE` policy `admin_profiles_self_update`:
    ```sql
    CREATE POLICY admin_profiles_self_update
    ON public.admin_profiles FOR UPDATE TO authenticated
    USING (user_id = auth.uid() AND active)
    WITH CHECK (user_id = auth.uid() AND active);
    ```
  - `active`, `user_id`, and `created_at` remain non-updatable by `authenticated`.
- **Storage (`admin-avatars`):**
  - Create private bucket `admin-avatars` (`public = false`, `file_size_limit = 5242880`, `allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']`) in both the migration and `supabase/config.toml`.
  - Add `storage.objects` RLS policies for `bucket_id = 'admin-avatars'` requiring `(SELECT private.is_active_admin())` and `(storage.foldername(name))[1] = auth.uid()::text` for `SELECT`, `INSERT`, and `DELETE`, so each admin can only access their own avatar prefix.

### 4. Authenticated Avatar Route
- **File:** `app/admin/(protected)/account/avatar/route.ts`
- Uses `readAdmin()` (returns `404` with `Cache-Control: private, no-store` if unauthenticated or `profile.avatar_path` is null).
- Downloads `profile.avatar_path` from `admin-avatars` and returns the binary stream with `Content-Type: image/webp`, `X-Content-Type-Options: nosniff`, and `Cache-Control: private, max-age=3600` when requested with `?v=<avatar_path>` (or `private, no-store` without `v`).
- `lib/admin/auth.ts` updates `getAdminProfile` to select `display_name, avatar_path`.

### 5. Account Server Actions
- **File:** `lib/admin/account-actions.ts`
- All actions call `requireAdmin()`, validate inputs with Zod, and return structured `{ ok: boolean; message?: string; errors?: Record<string, string> }`.
- **`updateDisplayName`:** Trims and validates `display_name` (1–80 chars). Updates `admin_profiles.display_name` for `user.id`. Revalidates `/admin` (`layout`) and `/admin/settings`.
- **`uploadAvatar`:** Accepts `FormData` with `avatar` file. Validates MIME (`image/jpeg`, `image/png`, `image/webp`) and size (≤ 5 MiB). Uses `sharp` with `limitInputPixels: 40_000_000` to auto-orient (`.rotate()`), center-crop to `256×256`, and encode as WebP (`quality: 84`), stripping EXIF metadata. Uploads to `admin-avatars` at `<user.id>/<randomUUID>.webp`, updates `admin_profiles.avatar_path`, then best-effort removes the previous `avatar_path` if present. Revalidates `/admin` (`layout`) and `/admin/settings`.
- **`removeAvatar`:** Sets `admin_profiles.avatar_path = null`, best-effort removes the old storage object, and revalidates `/admin` (`layout`) and `/admin/settings`.
- **`updateEmail`:** Validates email format with Zod, rejects if identical to current email (case-insensitive). Calls `client.auth.updateUser({ email })`. On success, returns a clear confirmation-pending message and revalidates `/admin/settings` so `user.new_email` renders in the pending banner.
- **`updatePassword`:** Validates `currentPassword` (non-empty), `newPassword` (8–128 chars), and `confirmPassword` (matches `newPassword`). Verifies `currentPassword` via `client.auth.signInWithPassword({ email: user.email, password: currentPassword })`; if invalid, returns a field error on `currentPassword`. Otherwise calls `client.auth.updateUser({ password: newPassword })`.

### 6. UI Components & Layout
- **Header & Dropdown (`components/admin/admin-shell.tsx`, `app/admin/(protected)/layout.tsx`, `components/admin/admin.module.css`):**
  - Pass `avatarUrl` (`profile.avatar_path ? "/admin/account/avatar?v=" + encodeURIComponent(profile.avatar_path) : null`) into `AdminShell`.
  - Add a small circular avatar component (`26px` in `.accountTrigger`, `36px` in `.accountLabel`) showing the avatar image or a subtle `#fbeeee` / `#9d1820` initials badge derived from `displayName`.
  - Keep `aria-label={`Account: ${displayName}`}` on `.accountTrigger`.
- **Settings Page (`app/admin/(protected)/settings/page.tsx`, `components/admin/account-settings.tsx`):**
  - Server Component loads `requireAdmin()` and passes `displayName`, `email`, `pendingEmail` (`user.new_email ?? null`), `avatarUrl`, and `lastSignInAt` (`user.last_sign_in_at ?? null`) to the client `AccountSettings` component.
  - Four clean white cards stacked inside `.settingsPage` (`max-width: 760px`), using existing admin tokens (`#e6e6e4` border, `#a71921` primary CTA, `#f7f7f6` surface, Sonner toasts + inline accessible feedback):
    1. **Profile:** 72px circular avatar preview (or initials fallback), hidden `<input type="file" accept="image/jpeg,image/png,image/webp">` triggered by **Upload photo** / **Change photo**, **Remove** button when an avatar is set, file hint (`JPEG, PNG, or WebP up to 5 MB`), and the **Display name** form (`Save profile`).
    2. **Email address:** Shows current email, an amber/neutral pending notice when `pendingEmail` is present (`Confirmation pending for <pendingEmail>. Check your inbox to complete the change.`), and a **New email** form (`Update email`).
    3. **Password:** **Current password**, **New password** (min 8 characters), and **Confirm new password** inputs with show/hide toggles (`Update password`).
    4. **Account info:** Compact `<dl>` with `Access` (`Administrator`), `Email` (current email), `Last sign-in` (formatted date/time or `—`), plus a **Sign Out** button that triggers a confirmation dialog matching `AdminShell`.

## Verification Plan

- Database migration & RLS verification (confirm `admin_profiles` self-update allows `display_name`/`avatar_path` and blocks `active` mutation; `admin-avatars` bucket enforces active-admin + own-folder RLS).
- Typecheck (`pnpm exec tsc --noEmit`), lint (`pnpm lint`), and production build (`pnpm build`).
- Playwright E2E tests covering:
  - **View Website** has `target="_blank"` and `rel` containing `noopener`.
  - Small Love Exposure logo renders in the desktop sidebar and mobile drawer.
  - Profile picture upload, header/dropdown avatar rendering, replacement, and removal (reverting to initials).
  - Display name update reflected in Settings and header.
  - Email change validation and pending confirmation state.
  - Password change (rejecting wrong current password, succeeding with valid current password, and signing in with the new password).
  - Existing `tests/e2e/admin-auth.spec.ts` continues to pass unchanged.
