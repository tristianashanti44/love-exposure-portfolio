# Admin CMS refinement acceptance guide

This guide covers the approved admin CMS refinement and project-management design.

## Before testing

- Use an active administrator account in a disposable environment. Do not use a real personal account or share its password.
- The hosted verification used temporary categories/projects and disposable administrator accounts. Those rows and accounts were removed after verification; the hosted database is currently empty of portfolio content and QA media.
- Run the app against the intended Supabase project and use `localhost` for interactive development checks. The current `127.0.0.1:3000` dev origin has an environment HMR handshake issue; production or `localhost` is the verified interactive origin.

## Scenarios

### CMS-01 — Sign in and dashboard

1. Open `/admin/login` while signed out.
2. Enter valid administrator credentials and sign in.
3. Check the dashboard summary cards and Quick actions.

**Expected:** The logo appears above the form, password visibility can be toggled without losing its value, sign-in redirects to `/admin/dashboard`, and Add Category opens the category creation flow.

**Result:** Pass — focused browser checks and the auth E2E coverage.

### CMS-02 — Category collection and filters

1. Open Categories.
2. Confirm cards show the cover or neutral placeholder, name, public slug, status, and total projects including drafts.
3. Search by part of a name and then by part of a slug.
4. Combine the search with Draft or Published.
5. Clear the filters; also check an empty collection and a no-match filter.

**Expected:** Results update while typing, filters combine, order controls remain available only on the full collection, and empty collection and no-match messages are different.

**Result:** Pass — hosted browser check verified the card/count/filter surface; local repeatable E2E is prepared but requires the loopback Supabase fixture stack.

### CMS-03 — Create and edit a category

1. Open Add category from the dashboard or Categories.
2. Enter a name and confirm the slug suggestion and public path.
3. Choose a still cover and optional hover media, then save as Draft.
4. Edit the saved category, change its description, and save.
5. For a published category, change the slug and confirm the public URL warning.

**Expected:** The drawer/modal uses the shared form, validation keeps values after a failed save, published categories require a still, legacy external project URLs remain stored but are not exposed as an editable field, and the old/new public paths are invalidated on a slug change.

**Result:** Partial — hosted create, edit, media prefill, save-and-close behavior, and legacy URL preservation were verified; the separate published slug-change request remains unrun.

### CMS-04 — Guarded category deletion

1. Open Delete on a category with projects.
2. Check the warning names the category and project count.
3. Try an incorrect name and confirm deletion is disabled or rejected without changing data.
4. Type the exact current name and delete.

**Expected:** The dialog stays open on an error. The confirmed delete cascades only that category's project rows, preserves unrelated records and media, and removes the public category route.

**Result:** Pass — hosted UI deletion cascaded three temporary projects; hosted SQL regression covered wrong-name, authorization, direct-delete denial, cascade, and preservation checks. Cleanup returned zero temporary category/project rows.

### CMS-05 — Media upload and picker

1. Open Media Library and choose a valid still file, then upload it.
2. Check the ready inventory card, private preview, filename, and alt-text update.
3. Try an invalid type or oversized file, then retry with the same selected file.
4. Remove an unreferenced upload and confirm the custom dialog.
5. In a category editor, choose a local still/GIF and an uploaded ready asset.

**Expected:** The UI explains validation failures, preserves failed selections, excludes incomplete rows from ready pickers, uses private previews, and refreshes inventory without a full document reload.

**Result:** Pass — hosted upload/private-preview/removal flow passed. A hosted cleanup edge case was found where the Storage API returned success without deleting an object; the cleanup finalizer and lookup policy were hardened, then the removal flow was reverified with zero media/storage rows. Local fixture E2E remains blocked by unavailable loopback Supabase credentials.

### CMS-06 — Project editor and preview

1. Open Projects for a category and add a project.
2. Try an iframe string, non-YouTube host, lookalike host, and malformed video ID.
3. Try watch, `youtu.be`, embed, and Shorts URLs with query parameters.
4. Save a project, edit its title/order/status, filter it, preview it, and delete it.

**Expected:** Only supported YouTube URLs are accepted; valid values save as the canonical watch URL and 11-character video ID. Counts include drafts, ordering is deterministic, draft preview is authenticated-only, failed saves preserve values, and deletion leaves the category and sibling projects.

**Result:** Pass — parser test passed; hosted browser check verified invalid feedback, valid short-link preview/save, filtering, project deletion, and count refresh. Loopback CRUD E2E is prepared but requires local Supabase credentials.

### CMS-07 — Public project presentation

1. Open a published category anonymously.
2. Check project order and that draft projects are absent.
3. Open a published project detail URL and then a draft, mismatched, or invalid project URL.
4. Check the legacy View Projects link for a category with no published projects.
5. Repeat the detail view at a narrow viewport.

**Expected:** Published projects only appear under a published parent; invalid/draft/mismatched details return not found. The detail shows optional metadata only when present, a lazy titled player, and a direct YouTube link. Legacy links appear only when no published CMS projects exist, and the layout keeps details above the player on narrow screens.

**Result:** Pass — hosted checks verified published order, hidden draft route (404), project detail, lazy player markup, a real playable YouTube embed, and empty-category legacy fallback. A provider-restricted/unavailable embed and final subjective three-width visual review remain manual.

### CMS-08 — Settings, logout, and public regression

1. Open Settings and verify the read-only display name, email, and Administrator role.
2. Open the account menu, cancel logout, then confirm logout.
3. Use Back and direct navigation to protected routes after signing out.
4. Check the public homepage, navigation, original artwork, category cards, reduced motion, and mobile menu.

**Expected:** Cancel leaves the session active; confirmed logout ends it and protected routes return to login. The public homepage composition and original asset manifest remain intact.

**Result:** Partial — auth and public read/visual tests are present and the asset baseline is recorded; the full three-width visual and post-logout browser pass remains manual because the loopback fixture stack is unavailable.

## Verification summary

- TypeScript: Pass (`pnpm exec tsc --noEmit`).
- Lint: Pass with existing repository warnings and raw-image warnings; no errors.
- Production build: Pass; protected project and public detail routes compile.
- Focused tests: 5 passed and 5 skipped. The passing tests covered YouTube parsing and public-read mapping; local CRUD suites are skipped before app execution when loopback Supabase credentials are absent.
- Hosted data: Temporary verification rows and the temporary administrator account are removed after checks; no hosted project/category/media/storage QA rows remain.
- Migration history: Local migration filenames now match all seven hosted migration versions (`20261209080602`, `20261209110001`, `20261209110730`, `20261209113325`, `20261209113431`, `20261209151013`, `20261209151112`); no migration replay is pending from the observed history.
- Database gate: Targeted hosted SQL/RLS/cascade checks passed; media cleanup was reverified end to end through the current app and catalog checks. The Supabase CLI pgTAP command was not available because the remote account lacks the required database-config privilege and the target does not expose pgTAP through the SQL tool; the new pgTAP assertions remain unrun.

## Remaining manual checks

- Review the CMS at approximately 360px, 768px, and 1440px for visual spacing, keyboard focus restoration, and long-form drawer scrolling.
- Run the local CRUD Playwright suites after providing a disposable loopback Supabase fixture and service key.
- Verify one real playable YouTube embed and one provider-restricted/unavailable embed separately; URL validation deliberately does not infer remote playability.
- Exercise a published slug change once against a disposable category and verify both the retired and new paths.
