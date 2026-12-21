# Admin CMS Shell & Account Settings Refinements — Acceptance Guide

**Design spec:** [2026-12-21-admin-account-and-shell-refinements-design.md](../superpowers/specs/2026-12-21-admin-account-and-shell-refinements-design.md)  
**Implementation plan:** [2026-12-21-admin-account-and-shell-refinements.md](../superpowers/plans/2026-12-21-admin-account-and-shell-refinements.md)

## Before testing

- Migration `supabase/migrations/20261221190000_admin_account_settings.sql` has been applied to both local and remote databases.
- Sign in with an active administrator account at `/admin/login`.
- Prepare one valid image (JPEG, PNG, or WebP, ≤ 5 MB) and one invalid file (e.g., plain text renamed to `notes.png`).

## Scenarios

### ACC-01 — "View Website" opens in a new tab
1. Sign in to `/admin/dashboard`.
2. Inspect or click **View Website** in the top bar.

**Expected:** The link points to `/`, has `target="_blank"` and `rel="noopener noreferrer"`, and opens the public portfolio in a new browser tab without leaving the admin workspace.

**Result:** Pass (Playwright `admin-account-settings.spec.ts`)

### ACC-02 — Small Love Exposure logo in sidebar and mobile drawer
1. On desktop (`> 768px`), check the top-left brand area of the admin sidebar.
2. Resize to mobile (`390×844`) and open the navigation menu drawer.

**Expected:** A small Love Exposure portrait logo (`/portfolio-assets/Logo.png`, ≤ 48px wide) appears cleanly beside **Love Exposure / Studio** in the desktop sidebar and beside **Love Exposure** in the mobile drawer.

**Result:** Pass (Playwright `admin-account-settings.spec.ts`)

### ACC-03 — Upload, persist, and remove profile picture
1. Go to `/admin/settings`.
2. Confirm initials fallback appears in both the Profile card and the top-right header account button.
3. Upload a valid JPEG, PNG, or WebP image (≤ 5 MB).
4. Reload `/admin/settings`.
5. Click **Remove**.

**Expected:** Uploading updates the Settings preview and header/dropdown avatars immediately (served from `/admin/account/avatar?v=...`), persists across reloads, and removing restores the initials fallback.

**Result:** Pass (Playwright `admin-account-settings.spec.ts`)

### ACC-04 — Reject invalid profile picture uploads
1. Go to `/admin/settings`.
2. Attempt to upload a non-image file disguised as `.png`.

**Expected:** An inline alert explains the file could not be processed as an image, and the existing avatar/initials remain unchanged.

**Result:** Pass (Playwright `admin-account-settings.spec.ts`)

### ACC-05 — Update display name
1. Go to `/admin/settings`, change **Display name**, and click **Save profile**.
2. Reload the page.

**Expected:** A success message appears, the top-right account trigger updates to the new display name, and the value persists after reload.

**Result:** Pass (Playwright `admin-account-settings.spec.ts`)

### ACC-06 — Request and complete an email change
1. Go to `/admin/settings` and submit your current email in **New email**.
2. Submit a different valid email address and reload the page.
3. Open the confirmation email(s) and follow the verification link(s), then log out and sign in with the new email.

**Expected:** Submitting the same email shows a validation error. Submitting a new email sends confirmation email(s) via Supabase Auth and displays a persistent **Confirmation pending for `<new email>`** notice. Following the confirmation links completes the email switch so signing in with the new email works and **Settings** displays the updated email.

**Result:** Pass (Playwright `admin-account-settings.spec.ts` including Mailpit verification links)

### ACC-07 — Change password with current-password verification
1. Go to `/admin/settings` and submit an incorrect **Current password** with a valid new password.
2. Submit the correct **Current password** with a matching new password (≥ 8 characters).
3. Sign out and sign back in with the new password.

**Expected:** Wrong current password returns a field-level error (`Current password is incorrect.`). Valid submission updates the password and allows signing back in with the new password.

**Result:** Pass (Playwright `admin-account-settings.spec.ts`)

### ACC-08 — Account info card and Log Out confirmation
1. On `/admin/settings`, inspect the **Account info** card (and the top-bar profile dropdown).
2. Click **Log Out** and confirm **Log Out**.

**Expected:** Displays `Administrator`, current email, and formatted last sign-in timestamp; clicking **Log Out** in either the top-bar dropdown or the **Account info** card opens the confirmation dialog and confirming ends the session and redirects to `/admin/login`.

**Result:** Pass (Playwright `admin-account-settings.spec.ts` & `admin-auth.spec.ts`)

### ACC-09 — Database & Storage RLS guardrails
1. As an active admin, update own `display_name` and `avatar_path`.
2. Attempt to update `admin_profiles.active`, another admin's row, or an invalid `avatar_path`.
3. As an inactive admin, attempt to update own `display_name`.

**Expected:** Own `display_name`/`avatar_path` update succeeds; `active` modification fails with `42501`; invalid `avatar_path` fails with `23514`; cross-user and inactive-admin updates affect 0 rows; `admin-avatars` bucket is private with 5 MiB limit.

**Result:** Pass (pgTAP `supabase/tests/admin-account-settings.test.sql` — 8/8 assertions)

## Verification summary

- **Database / RLS:** `supabase/tests/admin-account-settings.test.sql` — 8/8 passed.
- **Typecheck / Lint / Build:** `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm build` — all passed (0 errors, 0 warnings).
- **Playwright E2E:** `tests/e2e/admin-account-settings.spec.ts` — 4/4 passed (including Mailpit email-confirmation link completion + new-email login, and password change + new-password login); active-admin and mobile Log Out flows in `tests/e2e/admin-auth.spec.ts` — 2/2 passed.

## Remaining manual checks

- **Remote email & visual spot-check:** Confirm the sidebar logo size, top-bar profile dropdown spacing, and real-inbox email confirmation link behave cleanly against your remote Supabase project (`cqjynxbyycdennluwduu`).
