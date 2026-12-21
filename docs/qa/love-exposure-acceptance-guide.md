# Love Exposure acceptance guide

## Before testing

- Use the isolated Love Exposure local Supabase stack and a preview configured with its loopback URL and publishable key.
- Use disposable active administrator, inactive administrator, and regular accounts. The local Playwright helper creates these accounts when supplied with a loopback Supabase URL and a local service key.
- Run the launch-content test on a fresh local database to create the seven portfolio categories through the CMS. Leave the hosted project out of the local test run.

## LE-01 — Administrator access

1. While signed out, open Dashboard, Homepage, Categories, Media Library, and Settings directly.
2. Try signing in with an account that has no administrator profile, then with an inactive profile.
3. Sign in with an active profile. Check the account menu, View Website, and mobile navigation. Sign out and reopen a protected page.
4. Sign in again, disable the disposable profile in the local database, and reload Settings with the existing browser session.

**Expected.** Signed-out visitors reach sign-in. Ineligible accounts see a clear message. Disabling an active profile removes CMS access on the next request. Signing out clears local access.

## LE-02 — Homepage publishing

1. Edit the title and toggle one section off. Inspect Preview Homepage and open the public homepage in a separate browser context before saving.
2. Cancel a navigation away, a browser Back action, and a reload with unsaved changes.
3. Test an incomplete CTA pair and an unsafe URL, then enter a valid pair and save.
4. Reload the editor and the public homepage. Re-enable the hidden section.

**Expected.** Unsaved content stays in the editor. Navigation cancellation preserves edits. Validation gives a field error. A successful save reaches public visitors, and hidden content retains its saved values in the editor.

## LE-03 — Categories and publishing

1. Create a draft without a cover and check its public URL. Try publishing it without a cover.
2. Add a still cover, publish, and check the gallery and detail page from an anonymous context.
3. Try a duplicate Page URL. Rename the published category and test both URLs. Reorder unfiltered categories, then search and filter the list.
4. Unpublish and delete the test category. Check the public URL after each action.

**Expected.** Drafts and retired or unknown URLs return HTTP 404. Published categories show their correct media and project destination. Duplicate URLs and missing publish covers receive actionable feedback. The public gallery follows the saved order.

## LE-04 — Media lifecycle

1. Upload a still and a GIF. Check private preview with an administrator and anonymously.
2. Try an invalid image and an oversized file. Inspect any pending cleanup and retry it.
3. Attach a ready file to public content. Try deleting it while referenced, then remove the last reference and retry.
4. Check public bytes again using a fresh anonymous request. Repeat with a draft and a hidden homepage reference.

**Expected.** Only supported images can finish uploading. Unpublished bytes stay private. Referenced files cannot be removed, even for drafts and hidden sections. Failed cleanup stays retryable and disassociated files stop resolving publicly.

## LE-05 — Public layout and failure states

1. Review the seeded homepage on desktop, tablet, and phone. Navigate with Tab, Escape, and touch.
2. Hover a cover, then repeat with reduced motion. Open a local category and its View Projects link.
3. In a disposable environment, compare an empty gallery with a failed read and a missing cover.

**Expected.** The gallery uses three, two, and one columns. Modal focus remains inside the menu and returns on dismissal. Touch opens the category immediately. Reduced motion displays still media. Empty, failed, and missing media states remain distinct.

## Verification status

Local acceptance completed against the loopback preview at `http://127.0.0.1:3138` and the isolated Supabase stack.

- LE-01 passed. Six administrator authentication and navigation checks passed, including inactive, missing-profile, disabled-session, mobile-drawer, and sign-out cases.
- LE-02 passed. CTA validation, unsaved Back protection, saved homepage visibility, and Works navigation were verified. The save test uses a unique query on its post-save admin request so the check observes a fresh server response under Cache Components.
- LE-03 passed. Draft validation, filtering, deletion, publish, rename, unpublish, unknown-route, duplicate URL, and category ordering checks passed. The seven launch categories were seeded through the CMS in a separate run and remain in the local database.
- LE-04 passed. Invalid and valid uploads, private previews, alt text, guarded removal, unpublish, public media access, cleanup, and final deletion passed.
- LE-05 passed. Public reads and all 13 visual checks passed across desktop, tablet, phone, touch, focus, reduced motion, failed media, shallow menus, and the supplied Internship alternate image.
- The final Playwright run passed 30 tests and skipped one fresh-database seed case.
- The fresh-schema SQL suite passed 67/67 assertions before launch data was entered. A later rerun against the seeded database is not an equivalent fresh-schema check because its empty-table assertions intentionally see the seven seeded categories and six curated media rows.
- TypeScript, lint, whitespace checks, production build, privileged-key bundle scan, and graph update passed. The production-server launch remains unavailable under the local PowerShell execution policy, so browser evidence uses the loopback development preview. Hosted configuration, account provisioning, and deployment remain separate.
