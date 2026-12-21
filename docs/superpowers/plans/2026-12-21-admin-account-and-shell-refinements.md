# Admin CMS Shell & Account Settings Refinements — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refine the admin CMS shell (open "View Website" in a new tab, add a small Love Exposure logo in the sidebar/drawer, show admin avatar in the header/dropdown) and turn `/admin/settings` into a full Account Settings screen supporting profile picture upload/replace/remove, display name editing, standard Supabase email change confirmation, password change, and account info.

**Architecture:** Add `avatar_path` to `public.admin_profiles` with column-restricted self-update RLS (`display_name`, `avatar_path` only) plus a private `admin-avatars` Storage bucket. Normalize avatar uploads server-side with `sharp` (256×256 WebP, EXIF stripped) in `lib/admin/account-actions.ts`, serve them via an authenticated `/admin/account/avatar` route with `?v=<avatar_path>` cache busting, and render the avatar and forms across `AdminShell` and `AccountSettings`.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Zod, `sharp`, Supabase (Postgres RLS, Storage, Auth), CSS Modules, Sonner, Playwright, pgTAP.

**Spec:** [Admin CMS shell & account settings refinements design](../specs/2026-12-21-admin-account-and-shell-refinements-design.md)

## Relevant Skills

- `supabase` & `supabase-postgres-best-practices` for migration, column-restricted grants, and Storage RLS.
- `vercel-react-best-practices` for Server Component data loading, Server Actions, and minimal Client Component boundaries.
- `accessibility` for focus management, form field errors (`aria-invalid`, `aria-describedby`), and password toggle semantics.
- `acceptance-verify` for final requirements audit and QA guide generation.

## Global Constraints

- Use `pnpm`, `@/` imports, and Server Components by default; keep Client Components strictly for interactive forms and dialogs.
- Never allow authenticated admins to update `admin_profiles.active`, `user_id`, or another admin's row.
- Keep admin avatars completely separate from portfolio `media_assets` and the portfolio **Media Library**.
- Preserve existing E2E hooks: `aria-label="Account: <displayName>"` on the header account trigger and visible current email text on `/admin/settings`.
- Do not commit, push, or deploy without explicit user authorization.

## Review Focus

- **Privilege escalation on `admin_profiles`:** Updating `active` or another user's `admin_profiles` row as an authenticated admin must fail with permission error (`42501`).
- **Invalid or oversized avatar uploads:** Uploading a non-image file (e.g., plain text with `.png` extension), GIF, or file > 5 MiB must return a clear inline error without altering `avatar_path` or leaving an orphan object in `admin-avatars`.
- **Stale avatar caching on replace/remove:** Replacing or removing a PFP must immediately show the new avatar or initials fallback in both `/admin/settings` and the header/dropdown (`?v=<avatar_path>` + `revalidatePath("/admin", "layout")`).
- **Wrong current password on password change:** Submitting an incorrect `currentPassword` must return a field-level error without changing the password or logging the admin out.
- **Mobile & narrow-viewport layout (`390×844`):** Sidebar logo in the mobile drawer, compact avatar + truncated name in `.accountTrigger`, and stacked Settings cards must remain legible with ≥ 40px touch targets and no horizontal overflow.

---

## File Structure

- **Create:** `supabase/migrations/20261221190000_admin_account_settings.sql` — `admin_profiles.avatar_path`, column-restricted self-update grant & RLS, private `admin-avatars` bucket & per-user active-admin Storage RLS.
- **Create:** `supabase/tests/admin-account-settings.test.sql` — pgTAP tests for schema, column-restricted grants, RLS, and `admin-avatars` bucket policies.
- **Modify:** `supabase/config.toml` — register `[storage.buckets.admin-avatars]`.
- **Modify:** `lib/supabase/database.types.ts` — add `avatar_path: string | null` to `admin_profiles`.
- **Modify:** `lib/admin/auth.ts` — include `avatar_path` in `getAdminProfile`.
- **Create:** `app/admin/(protected)/account/avatar/route.ts` — authenticated avatar proxy route.
- **Create:** `lib/admin/account-actions.ts` — Server Actions (`updateDisplayName`, `uploadAvatar`, `removeAvatar`, `updateEmail`, `updatePassword`).
- **Modify:** `app/admin/(protected)/layout.tsx` — compute and pass `avatarUrl` to `AdminShell`.
- **Modify:** `components/admin/admin-shell.tsx` — new-tab View Website link, small sidebar/drawer logo, circular avatar/initials in header trigger and dropdown.
- **Create:** `components/admin/account-settings.tsx` — interactive Profile, Email, Password, and Account Info cards.
- **Modify:** `app/admin/(protected)/settings/page.tsx` — load admin data and render `AccountSettings`.
- **Modify:** `components/admin/admin.module.css` — styles for sidebar logo, header/dropdown avatars, and Account Settings cards.
- **Create:** `tests/e2e/admin-account-settings.spec.ts` — Playwright E2E tests covering shell refinements and all Account Settings flows.

---

## Task 1: Database & Storage Migration for Admin Account Settings

**Files:**
- Create: `supabase/migrations/20261221190000_admin_account_settings.sql`
- Modify: `supabase/config.toml:120-130`
- Modify: `lib/supabase/database.types.ts:23-47`
- Test: `supabase/tests/admin-account-settings.test.sql`

**Interfaces:**
- Produces:
  - `public.admin_profiles.avatar_path` (`text | null`, constrained to `^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$`)
  - Column-restricted `UPDATE (display_name, avatar_path)` + `admin_profiles_self_update` RLS policy for active admins
  - Private `admin-avatars` Storage bucket (`5 MiB`, `image/jpeg`, `image/png`, `image/webp`) with active-admin own-folder RLS (`(storage.foldername(name))[1] = auth.uid()::text`)

- [ ] **Step 1: Write pgTAP test `supabase/tests/admin-account-settings.test.sql`**

Verify:
- `public.admin_profiles` has column `avatar_path`.
- Active admin (`00000000-0000-0000-0000-000000000101`) can `UPDATE public.admin_profiles SET display_name = 'Updated Admin', avatar_path = '00000000-0000-0000-0000-000000000101/00000000-0000-0000-0000-000000000301.webp' WHERE user_id = auth.uid()`.
- Active admin updating `avatar_path` to an invalid format (e.g. `'../evil.png'`) fails with `23514`.
- Active admin attempting `UPDATE public.admin_profiles SET active = false WHERE user_id = auth.uid()` fails with `42501`.
- Active admin attempting to update another admin's `display_name` updates `0` rows.
- Inactive admin attempting to update their own `display_name` updates `0` rows.
- Storage bucket `admin-avatars` exists with `public = false` and `file_size_limit = 5242880`.

- [ ] **Step 2: Create migration `supabase/migrations/20261221190000_admin_account_settings.sql`**

Implement:
- `ALTER TABLE public.admin_profiles ADD COLUMN avatar_path text CHECK (avatar_path IS NULL OR avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.webp$');`
- `GRANT UPDATE (display_name, avatar_path) ON public.admin_profiles TO authenticated;`
- `CREATE POLICY admin_profiles_self_update ON public.admin_profiles FOR UPDATE TO authenticated USING (user_id = auth.uid() AND active) WITH CHECK (user_id = auth.uid() AND active);`
- `INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES ('admin-avatars', 'admin-avatars', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]) ON CONFLICT (id) DO UPDATE SET ...;`
- Storage RLS policies on `storage.objects` for `bucket_id = 'admin-avatars'` requiring `(SELECT private.is_active_admin())` and `(storage.foldername(name))[1] = auth.uid()::text` for `SELECT`, `INSERT`, and `DELETE` (matching the existing `storage.allow_any_operation(...)` style used in `20261209080602_love_exposure_schema.sql`).

- [ ] **Step 3: Register `admin-avatars` bucket in `supabase/config.toml` and update `lib/supabase/database.types.ts`**

- In `supabase/config.toml`, add `[storage.buckets.admin-avatars]` (`public = false`, `file_size_limit = "5MiB"`, `allowed_mime_types = ["image/jpeg", "image/png", "image/webp"]`).
- In `lib/supabase/database.types.ts`, add `avatar_path: string | null` to `admin_profiles.Row` and `avatar_path?: string | null` to `admin_profiles.Insert` and `admin_profiles.Update`.

- [ ] **Step 4: Apply migration locally and run pgTAP tests**

Run: `supabase db push --local` (or `supabase migration up --local`) and `supabase test db` (or run `supabase/tests/admin-account-settings.test.sql` against local Postgres).
Expected: Migration applies cleanly and all pgTAP assertions pass.

---

## Task 2: Avatar Proxy Route, Auth Profile Query & Account Server Actions

**Files:**
- Modify: `lib/admin/auth.ts:5-9`
- Create: `app/admin/(protected)/account/avatar/route.ts`
- Create: `lib/admin/account-actions.ts`

**Interfaces:**
- Consumes: `admin_profiles.avatar_path`, `admin-avatars` bucket from Task 1; `requireAdmin`, `readAdmin` from `lib/admin/auth.ts`.
- Produces:
  - `getAdminProfile(...)` returning `{ display_name: string; avatar_path: string | null } | null`
  - `GET /admin/account/avatar` returning `image/webp` stream (200) or 404 (`Cache-Control: private, no-store`)
  - `export type AccountActionResult = { ok?: boolean; message?: string; errors?: Record<string, string> };`
  - `export async function updateDisplayName(_prev: AccountActionResult, formData: FormData): Promise<AccountActionResult>`
  - `export async function uploadAvatar(formData: FormData): Promise<AccountActionResult & { avatarUrl?: string }>`
  - `export async function removeAvatar(): Promise<AccountActionResult>`
  - `export async function updateEmail(_prev: AccountActionResult, formData: FormData): Promise<AccountActionResult & { pendingEmail?: string }>`
  - `export async function updatePassword(_prev: AccountActionResult, formData: FormData): Promise<AccountActionResult>`

- [ ] **Step 1: Update `lib/admin/auth.ts` to select `avatar_path`**

Change `.select("display_name")` in `getAdminProfile` to `.select("display_name, avatar_path")`.

- [ ] **Step 2: Implement authenticated avatar route `app/admin/(protected)/account/avatar/route.ts`**

- Call `readAdmin()`. If `!admin || !admin.profile.avatar_path`, return `new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } })`.
- Download `admin.profile.avatar_path` from `admin.client.storage.from("admin-avatars")`. If error or missing, return 404 with `private, no-store`.
- Check `new URL(request.url).searchParams.get("v") === admin.profile.avatar_path`: set `Cache-Control` to `"private, max-age=3600"` when version matches, otherwise `"private, no-store"`.
- Return `new Response(file.stream(), { headers: { "Content-Type": "image/webp", "X-Content-Type-Options": "nosniff", "Cache-Control": cacheControl } })`.

- [ ] **Step 3: Implement Server Actions in `lib/admin/account-actions.ts`**

Implement `"use server"` actions:
- **`updateDisplayName`:** Zod schema `z.string().trim().min(1, "Enter a display name.").max(80, "Display name must be 80 characters or fewer.")`. Update `admin_profiles` for `user.id`. Call `revalidatePath("/admin", "layout")` and `revalidatePath("/admin/settings")`.
- **`uploadAvatar`:** Extract `formData.get("avatar")` as `File`. Validate MIME in `["image/jpeg", "image/png", "image/webp"]` and `size > 0 && size <= 5 * 1024 * 1024`. Decode with `sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, failOn: "warning" })`, verify `metadata.format` is `jpeg | png | webp`, transform `.rotate().resize(256, 256, { fit: "cover" }).webp({ quality: 84 }).toBuffer()`. Upload to `admin-avatars` at `${user.id}/${randomUUID()}.webp` with `{ contentType: "image/webp", upsert: false }`. Update `admin_profiles.avatar_path`; if DB update fails, remove the newly uploaded object and return error. Otherwise, best-effort remove previous `profile.avatar_path` if present. Revalidate `/admin` (`layout`) and `/admin/settings`, returning `{ ok: true, message: "Profile picture updated.", avatarUrl: "/admin/account/avatar?v=" + encodeURIComponent(nextPath) }`.
- **`removeAvatar`:** If `!profile.avatar_path`, return `{ ok: true }`. Update `admin_profiles` to `{ avatar_path: null }`, best-effort remove old `profile.avatar_path` from `admin-avatars`, revalidate `/admin` (`layout`) and `/admin/settings`.
- **`updateEmail`:** Validate `email` with `z.email("Enter a valid email address.")`. Normalize trimmed lowercase; if equal to `(user.email ?? "").toLowerCase()`, return `{ errors: { email: "Enter a different email address." } }`. Call `client.auth.updateUser({ email: nextEmail })`. On success, revalidate `/admin/settings` and return `{ ok: true, pendingEmail: nextEmail, message: "Confirmation email sent. Check your inbox to complete the change." }`.
- **`updatePassword`:** Validate `currentPassword` (min 1), `newPassword` (min 8, max 128), `confirmPassword` (matches `newPassword`). Verify `currentPassword` via `client.auth.signInWithPassword({ email: user.email, password: currentPassword })`; on failure, return `{ errors: { currentPassword: "Current password is incorrect." } }`. Call `client.auth.updateUser({ password: newPassword })`; return `{ ok: true, message: "Password updated." }`.

- [ ] **Step 4: Run TypeScript check**

Run: `pnpm exec tsc --noEmit`
Expected: PASS with 0 errors.

---

## Task 3: Admin Shell Refinements (New-Tab View Website, Sidebar Logo, Header & Dropdown Avatar)

**Files:**
- Modify: `app/admin/(protected)/layout.tsx:9-13`
- Modify: `components/admin/admin-shell.tsx:19-74`
- Modify: `components/admin/admin.module.css:6-27`, `components/admin/admin.module.css:41-56`, `components/admin/admin.module.css:105-115`
- Test: `tests/e2e/admin-account-settings.spec.ts`

**Interfaces:**
- Consumes: `profile.avatar_path` from `lib/admin/auth.ts`, `/admin/account/avatar` from Task 2.
- Produces:
  - `AdminShell` prop `avatarUrl: string | null`
  - Shared helper `getInitials(displayName: string): string` (or small inline avatar element reused in header trigger & dropdown)
  - New-tab View Website link (`target="_blank" rel="noopener noreferrer"`)
  - Small Love Exposure logo (`/portfolio-assets/Logo.png`) in `.brand` and `.drawerHead`

- [ ] **Step 1: Write initial Playwright shell tests in `tests/e2e/admin-account-settings.spec.ts`**

Add tests asserting (for a signed-in local admin):
- **View Website** link in the header has `href="/"`, `target="_blank"`, and `rel` containing `noopener`.
- Desktop sidebar renders `/portfolio-assets/Logo.png` beside "Love Exposure" with rendered width `<= 48px` and natural dimensions loaded.
- Mobile drawer (`390×844`) also renders `/portfolio-assets/Logo.png` beside "Love Exposure".
- Header account button keeps `aria-label="Account: Local test administrator"` and renders an initials fallback avatar when no PFP is set.

- [ ] **Step 2: Run the shell E2E test to verify it fails before edits**

Run: `pnpm exec playwright test tests/e2e/admin-account-settings.spec.ts`
Expected: FAIL (`target` attribute missing on View Website, sidebar logo missing).

- [ ] **Step 3: Pass `avatarUrl` from `app/admin/(protected)/layout.tsx` and update `components/admin/admin-shell.tsx` + `components/admin/admin.module.css`**

- In `app/admin/(protected)/layout.tsx`: compute `const avatarUrl = profile.avatar_path ? "/admin/account/avatar?v=" + encodeURIComponent(profile.avatar_path) : null;` and pass `avatarUrl={avatarUrl}` to `<AdminShell>`.
- In `components/admin/admin-shell.tsx`:
  - Update `.brand` in `<aside>` to render `<Image src="/portfolio-assets/Logo.png" alt="" width={38} height={22} className={styles.brandLogo} priority />` beside `<div>Love Exposure <span>Studio</span></div>`.
  - Update `.drawerHead` to render `<div className={styles.drawerBrand}><Image src="/portfolio-assets/Logo.png" alt="" width={34} height={20} className={styles.brandLogo} /><DialogTitle>Love Exposure</DialogTitle></div>`.
  - Update `<Link href="/" target="_blank" rel="noopener noreferrer" className={styles.viewSite} aria-label="View Website (opens in a new tab)" title="View Website (opens in a new tab)">View Website <ExternalLink size={15} aria-hidden="true" /></Link>`.
  - Add a compact circular avatar (rendering `<img src={avatarUrl} alt="" />` when set, or uppercase initials in a crimson-tinted circle when null) inside `.accountTrigger` (`26px`) and `.accountLabel` (`36px`). Keep `aria-label={`Account: ${displayName}`}` on `.accountTrigger`.
- In `components/admin/admin.module.css`:
  - Style `.brand` and `.drawerBrand` as aligned flex rows (`gap: 10px`), `.brandLogo` (`width: 38px; height: auto; flex-shrink: 0; object-fit: contain;`), `.accountTrigger` as inline-flex with `gap: 8px`, `.avatarCircle` / `.avatarSm` (`26px`) / `.avatarMd` (`36px`) with `border-radius: 999px; object-fit: cover; background: #fbeeee; color: #9d1820; font-weight: 700;`.

- [ ] **Step 4: Run shell E2E tests and existing auth tests**

Run: `pnpm exec playwright test tests/e2e/admin-account-settings.spec.ts tests/e2e/admin-auth.spec.ts`
Expected: PASS.

---

## Task 4: Account Settings Page UI & Full End-to-End Verification

**Files:**
- Create: `components/admin/account-settings.tsx`
- Modify: `app/admin/(protected)/settings/page.tsx`
- Modify: `components/admin/admin.module.css:153-164`
- Modify: `tests/e2e/admin-account-settings.spec.ts`

**Interfaces:**
- Consumes: `updateDisplayName`, `uploadAvatar`, `removeAvatar`, `updateEmail`, `updatePassword` from `lib/admin/account-actions.ts`; `signOut` from `lib/admin/auth-actions.ts`.
- Produces: `AccountSettings` client component rendered by `/admin/settings` with Profile (PFP + Display Name), Email Address (current + pending confirmation), Password (current/new/confirm + toggles), and Account Info (role, email, last sign-in, Sign Out confirmation).

- [ ] **Step 1: Add full Account Settings E2E tests to `tests/e2e/admin-account-settings.spec.ts`**

Add Playwright tests verifying:
1. **Profile picture upload, replacement, invalid file rejection, and removal:**
   - Uploading a non-image file (`notes.png` with plain text) shows an inline error alert and keeps initials fallback.
   - Uploading a valid PNG updates the Settings preview and header/dropdown avatar (`img[src^="/admin/account/avatar?v="]` loads with `naturalWidth > 0`).
   - Reloading `/admin/settings` preserves the avatar.
   - Clicking **Remove** removes the avatar and restores initials in Settings and header.
2. **Display name update:**
   - Editing display name and submitting **Save profile** updates the input, header account trigger (`aria-label="Account: <new name>"`), and persists across reload.
3. **Email address update:**
   - Submitting the same email shows a validation error.
   - Submitting a new valid email triggers Supabase confirmation flow and displays the confirmation-pending notice with the new email (and persists `user.new_email` notice across reload).
4. **Password change:**
   - Submitting a wrong current password shows `"Current password is incorrect."` and leaves password unchanged.
   - Submitting the valid current password + matching new password (`>= 8` chars) succeeds, and signing out + signing back in with the new password succeeds.
5. **Account info card:**
   - Displays `Administrator`, the account's current email text, a last sign-in timestamp, and a working **Sign Out** button with confirmation dialog.

- [ ] **Step 2: Run the new E2E tests to verify they fail before UI implementation**

Run: `pnpm exec playwright test tests/e2e/admin-account-settings.spec.ts`
Expected: FAIL (interactive Account Settings forms do not exist yet).

- [ ] **Step 3: Implement `components/admin/account-settings.tsx`, wire `app/admin/(protected)/settings/page.tsx`, and add styles in `components/admin/admin.module.css`**

- In `app/admin/(protected)/settings/page.tsx`:
  - Keep `requireAdmin()`, compute `avatarUrl`, `pendingEmail = user.new_email ?? null`, `lastSignInAt = user.last_sign_in_at ?? null`, and render `<AccountSettings ... signOut={signOut} />`.
- In `components/admin/account-settings.tsx`:
  - **Profile card:** 72px circular avatar preview (or initials fallback), hidden `<input type="file" accept="image/jpeg,image/png,image/webp">` triggered by **Upload photo** / **Change photo**, **Remove** button when `avatarUrl` is set, format/size hint (`JPEG, PNG, or WebP up to 5 MB`), inline `role="alert"` error, plus Display Name form (`useActionState(updateDisplayName, {})`, `router.refresh()` + `toast.success(...)` on success).
  - **Email address card:** Displays current email, shows a neutral/amber status callout when `pendingEmail` is present, and renders `New email` input + `Update email` submit button (`useActionState(updateEmail, {})`).
  - **Password card:** `Current password`, `New password` (`minLength={8}`), `Confirm new password` with accessible show/hide toggle buttons (matching `LoginForm`), wired to `useActionState(updatePassword, {})`, resetting inputs on success.
  - **Account info card:** `<dl className={styles.profileDetails}>` showing `Access` (`Administrator`), `Email` (`email`), `Last sign-in` (formatted date or `—`), plus a **Sign Out** button opening a Radix `Dialog` confirmation matching `AdminShell`.
- In `components/admin/admin.module.css`:
  - Add `.settingsStack`, `.settingsCard`, `.avatarEditor`, `.avatarLg` (`72px`), `.avatarActions`, `.settingsForm`, `.pendingNotice`, `.settingsSuccess`, with responsive mobile stacking (`<= 600px`).

- [ ] **Step 4: Run full verification suite**

Run:
1. `pnpm exec tsc --noEmit`
2. `pnpm lint`
3. `pnpm build`
4. `pnpm exec playwright test tests/e2e/admin-account-settings.spec.ts tests/e2e/admin-auth.spec.ts`

Expected: All checks and Playwright tests PASS.

- [ ] **Step 5: Run `acceptance-verify` skill**

Audit implementation against [2026-12-21-admin-account-and-shell-refinements-design.md](../specs/2026-12-21-admin-account-and-shell-refinements-design.md) and produce a concise human-readable QA guide under `docs/qa/`.
