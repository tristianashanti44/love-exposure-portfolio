# Love Exposure Admin CMS Refinement Implementation Plan

> Use the approved execution workflow when work starts. This plan is awaiting approval. Commit, push, deployment, and hosted Supabase changes require separate authorization.

## Goal

Deliver a responsive admin CMS with working media uploads, category and project management, and published YouTube work in the established portfolio.

## Architecture

Extend the existing App Router, protected server actions, Supabase schema, and public data cache. Keep the public homepage presentation and its database-backed read path. Use [the approved design](../specs/2026-12-09-admin-cms-refinement-design.md) as the acceptance reference.

## Stack

Use pnpm, TypeScript, the installed Next.js and Cache Components, the existing Supabase clients, Tailwind, Radix and shadcn, Lucide, React Hook Form, Zod, Sonner, and Playwright.

## Relevant skills

- Use the project UI routing guidance, shadcn, and React Best Practices for app changes. Read `DESIGN.md` and the closest current screen before editing. Use the approved design document for the admin refinements and public project layout.
- Use systematic-debugging and Supabase for upload diagnosis, and Supabase Postgres Best Practices for migrations and RLS. Use CodeGraph for the structural questions and Graphify for the existing project map.
- Use Playwright for repeatable checks and Agent Browser for exploratory checks. Use verification-before-completion and run acceptance-verify once after the implementation.

## File and dependency map

| Task | Main files | Depends on |
| --- | --- | --- |
| 1. Baseline and upload diagnosis | `README.md`, `supabase/config.toml`, `tests/e2e/admin-media.spec.ts`, `components/admin/media-library.tsx`, `lib/admin/media-actions.ts` | Approved plan |
| 2. Projects schema and guarded category delete | `supabase/migrations/`, `supabase/tests/portfolio.test.sql`, `lib/supabase/database.types.ts` | Controlled stack from Task 1 |
| 3. Shared admin UI and account flows | `components/ui/`, `components/admin/{admin-shell,admin-dashboard,login-form,dirty-navigation}.tsx`, `components/admin/admin.module.css`, `app/admin/`, `lib/admin/{auth,auth-actions}.ts` | Visual and browser baseline |
| 4. Media Library and picker | `components/admin/{media-library,media-picker}.tsx`, `components/admin/media.module.css`, protected Media Library and media response routes, `lib/admin/{media-actions,media-inventory}.ts` | Diagnosed or scoped failure from Task 1 and shared UI from Task 3 |
| 5. Category cards and forms | Protected Categories routes, `components/admin/{category-list,category-editor}.tsx`, `lib/admin/categories.ts`, `lib/portfolio/{editor-fields,revalidation}.ts` | Tasks 2–4 |
| 6. Project editor and listing | New protected `categories/[id]/projects/page.tsx`, `components/admin/{project-list,project-editor}.tsx`, `components/portfolio/youtube-player.tsx`, `lib/admin/projects.ts`, `lib/portfolio/{project-fields,youtube,revalidation}.ts` | Tasks 2, 3, and 5 |
| 7. Public project presentation | `app/(public)/works/[slug]/page.tsx`, new `projects/[projectId]/page.tsx` under that route, `lib/portfolio/{public-content,types,revalidation}.ts`, `components/portfolio/youtube-player.tsx`, and public detail styles | Tasks 2 and 6 |
| 8. Acceptance | `supabase/tests/`, `tests/e2e/`, and a short guide under `docs/qa/` | Tasks 1–7 |

Use the existing `[id]` directory for category routes. Its parameter represents the `categoryId` in the design. Keep `@/` imports and Server Components for reads. Use Client Components for local interaction and state.

### Task 1. Record the baseline and reproduce the upload failure

- [ ] Inspect the current working tree, staged state, asset inventory, and route and action callers with CodeGraph. Record a baseline for `public/portfolio-assets/` that includes untracked files so final comparison covers the original assets.
- [ ] Read the installed Next.js documentation for route loading, Cache Components, Server Actions, revalidation, cookies, and proxy behavior. Check the current Supabase docs and CLI help before using provider commands.
- [ ] Confirm a disposable local Supabase target and loopback app. The app was configured for a hosted target during design review, and Docker was unavailable at that time. Verify the app's effective API origin and the fixture client's origin separately before running any test that writes. Use the existing local setup and test-account helper. Avoid resets and preserve existing local as well as hosted records.
- [ ] Capture the public homepage and the relevant admin screens on the controlled app. Record checks for hero, navigation, gallery cards, hover and reduced motion, and anonymous page reads. Use local fixtures and keep the existing screenshots as the visual reference.
- [ ] Run `pnpm exec playwright test tests/e2e/admin-media.spec.ts` under the local test setup. Reproduce with one valid still and one GIF, from both file selection and drag-and-drop. Record the first failing phase and sanitized response across selection, validation, browser auth state, reservation, Storage policy and MIME/size matching, finalization, metadata, and inventory refresh.
- [ ] Compare the local and hosted schema history, bucket settings, and actual Storage operation rules using read-only inspection. Record what differs and where the failure reproduces. If local upload succeeds, retain that evidence and identify which hosted request or log detail is still needed. Carry the independent UI work forward without guessing at a policy fix.

### Task 2. Add projects and enforce confirmed category deletion

**Interfaces**

`projects.category_id` references `categories.id`. Use `publication_status` with `draft` and `published`, consistent with categories. The guarded RPC `delete_category(p_category_id uuid, p_confirmation text)` returns the deleted category slug on success. Missing or changed targets and unauthorized calls fail without deleting records.

- [ ] Extend `supabase/tests/portfolio.test.sql` for active administrator, inactive administrator, authenticated non-admin, and anonymous outcomes. Assert reads of published projects under draft and published parents, denial of draft and write access to non-admins, category FK validation, and exact-name deletion. Assert that direct authenticated category deletion cannot bypass confirmation and that a confirmed delete removes draft and published projects in that category while preserving other rows, stored media, and homepage references.
- [ ] Run the SQL suite on the controlled baseline and verify that the new assertions expose the absent contracts. Generate the new migration filename with the Supabase CLI.
- [ ] Implement the additive project table with UUID identity, one required category FK using `ON DELETE CASCADE`, required title and canonical URL/ID, optional description/contribution/year/credits, nonnegative integer order, publication status, and timestamps. Use four-digit year bounds and a database check tying the canonical watch URL to the valid video ID. Index by category and order with deterministic row ordering. Reuse the repository's timestamp convention.
- [ ] Add explicit privileges and RLS. Active administrators can manage rows with `private.is_active_admin()`. Use published-category visibility from the existing public category projection or its existing policy-safe predicate for public project reads. Check policy evaluation in the actual anonymous and authenticated contexts and keep privileged helpers in the private schema.
- [ ] Implement the guarded category deletion through a narrowly granted RPC and private privileged helper. Check active administrator authorization in the helper and execute the delete only where the ID and exact current saved name match in the same database operation. Return the deleted slug. Remove the ordinary authenticated category DELETE grant and policy, and update existing app and test callers as part of the same feature release. Preserve Storage policies and media references.
- [ ] Apply the new migration to the verified local target. Run `pnpm dlx supabase test db` and check the assertion summary and failure count. Regenerate `lib/supabase/database.types.ts` with the local CLI and verify the generated diff. Rehearse incremental application and clean replay in disposable environments without resetting existing data.

### Task 3. Refine the admin shell, account flows, and dashboard

**Interfaces**

Keep `requireAdmin()`, the cookie-refresh path in `proxy.ts`, and the server action pattern. The dashboard's Add Category action links to `/admin/categories?create=1`. Task 5 consumes the query and opens the creation drawer. Shared UI lives in existing component locations and styles.

- [ ] Extend `tests/e2e/admin-auth.spec.ts` for the real logo, password toggle without value loss, neutral failure feedback, signed-in redirect to the dashboard, confirmation and cancellation of logout, inactive admin denial, and direct navigation after sign-out. Replace obsolete editor tests in `admin-homepage.spec.ts` with coverage for removed controls and the retained public homepage contract.
- [ ] Implement the shared CMS page frame, primary/secondary/destructive/ghost buttons, focus states, Skeletons, tooltip and confirmation patterns, and consistent inputs. Reuse existing Radix components and add only the shadcn primitives this work uses. Keep the current sidebar on wide screens, reflow the header and toolbars, and use the existing accessible navigation drawer at smaller widths.
- [ ] Cover session verification with the protected layout's Suspense fallback. Add segment `loading.tsx` boundaries where they cover the actual route data reads. Keep the dashboard, settings, and collection skeletons representative of their loaded layouts. Show real failure and retry UI through the existing error boundary. Keep mutations local to the affected item or form.
- [ ] Add `Logo.png` above the login form, in-field Eye/EyeOff control with labels and tooltips, disabled submit while signing in, and neutral auth feedback. Send successful sign-ins and already-authenticated administrator visits to the dashboard. Check existing `next` query consumers before removing obsolete login-only behavior.
- [ ] Put display name, authenticated email, and role in the read-only Settings card. In the menu, open the logout confirmation, keep Cancel first, wait for the existing current-session sign-out action, and redirect on success. Surface a retryable failure and block repeated confirmation while pending.
- [ ] Refine the four dashboard summary cards and quick actions. Remove the Homepage nav/dashboard actions, route, editor, and CMS-only action/schema imports after checking their callers. Keep the public data reader, retained homepage settings and view, shared media validation, and homepage cache paths used by public content.
- [ ] Run the focused auth, Homepage removal, and public baseline specs. Check canceled and confirmed logout, signed-out Back and direct requests, Settings wrapping, and navigation, account menu, and focus at desktop, tablet, and mobile widths.

### Task 4. Repair uploads and refine media selection

**Interfaces**

Reuse `getMediaInventory()`, `reserveMedia`, `finishMedia`, and the guarded cleanup and alt-text actions. Preserve the existing picker value contract for local references and uploaded IDs. Render friendly labels and resolve previews through the existing public or protected asset route as appropriate.

- [ ] Extend `tests/e2e/admin-media.spec.ts` with the reproduced failure or a controlled failure at the confirmed phase. Cover valid JPEG/PNG/WebP and GIF cases across focused checks, wrong type or oversized files, decode or finalize failure, an unauthorized request, retry, metadata, and refresh. Keep private previews and existing guarded removal covered. Check the intended access for a second active administrator where inventory can display another administrator's upload.
- [ ] Fix the first confirmed failing phase with the smallest change. Preserve one selected File across picker and drop input, shared MIME and size validation, authenticated reservation, safe unique paths and `upsert: false`, and verification of the stored object before marking it ready. If provider rules are the cause, change only the relevant rule, with matching migration evidence and real Storage API tests.
- [ ] Keep the original failure phase available for controlled diagnosis while translating it to readable UI copy. Keep failed selections retryable and distinguish a failed or incomplete row from a ready upload. Preserve verified ready media when a finalization response is ambiguous. Use the existing lifecycle for cleanup of incomplete, unreferenced files.
- [ ] Render the upload area as one panel with drag state, keyboard/touch Browse action, selected filename, validation feedback, and Upload. Refresh the inventory on success without a full document reload. The grid and picker offer search, source filters, media labels, previews, and distinct loading, empty, no-match, and error states.
- [ ] Update `media-picker.tsx` to browse local and ready-uploaded assets in both category slots. Filter incompatible media, keep the current selection until the administrator chooses a replacement, and preserve the original asset manifest and all files. Use the shared button and confirmation patterns for upload and removable uploads.
- [ ] Run the media spec using verified loopback origins. Check metadata persistence, ready-only inventory, retry and cleanup, real Storage authorization, and both reference sources. Recheck save-and-publish of each type of valid category reference in Task 5.

### Task 5. Build category cards, editor overlays, and confirmed delete

**Interfaces**

Extend `CategoryListItem` with a project count. Use `getCategoryEditor(id: string)` as a protected load for edit values. Keep `saveCategory(id: string | null, values: unknown)` returning the existing editor-result shape. Update `removeCategory(id: string, confirmation: string)` to use the guarded RPC and invalidate the returned slug.

- [ ] Extend `tests/e2e/admin-categories.spec.ts` with distinct empty and no-result states, URL and name filtering combined with status, real thumbnails, counts including drafts, separate View/Edit/Delete controls, drawer and modal keyboard behavior, duplicate slug, dirty forms, failed saves, and exact-name deletion when projects exist. Exercise category ordering and the dashboard shortcut.
- [ ] Update the category flows in `publishing.spec.ts`, `admin-media.spec.ts`, and the opt-in `launch-content.spec.ts` to use the dashboard redirect, new controls, and picker. Load legacy links as local fixture data for the compatibility assertion. Keep launch seeding opt-in and confined to an empty disposable local stack.
- [ ] Load counts from real project relationships in a set-based read, retain the category sort, and render a responsive card grid. Link the main card and View independently of Edit and Delete so buttons are outside the main link. Add accessible labels, tooltips, controlled filters, and clear actions. Keep category order and supported publication actions reachable without nested interactive controls.
- [ ] Reuse the category editor for a creation drawer and edit modal. Read the current category by ID for Edit, prefill the stored values and media, and show a local pending state while loading. Have the existing direct new/edit routes lead into the same overlays where needed, without retaining a second form implementation.
- [ ] Update category field validation and the form together. Trim and bound the name, derive a slug until manual override, retain server/database uniqueness, show the public path and published-slug warning, and keep the requested placeholders. Preserve existing status and optional fields. Require a valid still to publish and validate the selected uploaded media type and readiness using the existing data rules. Stop exposing the legacy project URL field and omit that column from ordinary category updates.
- [ ] Use the guarded category delete action with the exact typed name and a warning naming the category and project count. Keep the dialog open on an error and refresh the category data on success. Invalidate homepage gallery and category/project data using the deleted slug. On slug edits, invalidate the previous and new category paths and descendant reads.
- [ ] Run `pnpm exec playwright test tests/e2e/admin-categories.spec.ts tests/e2e/publishing.spec.ts` with local fixtures. Verify the real category route, preview media, description handling, saved slug and status, cascade outcome, unaffected assets, and retired public URLs. Recheck public project URLs after Task 7.

### Task 6. Add projects, validation, preview, and ordering

**Interfaces**

`parseYouTubeUrl(value: string)` returns `{ videoId: string; url: string }` for a valid URL, or `null`. `projectFields` in `lib/portfolio/project-fields.ts` is the Zod schema for title, YouTube URL, description, contribution, year, credits, display order, and status. `saveProject(categoryId: string, projectId: string | null, values: unknown)` and `removeProject(categoryId: string, projectId: string)` use the existing editor-result conventions. Define a reusable YouTube player that takes a validated `videoId` and descriptive `title`, with preview behavior controlled by its calling surface.

- [ ] Add `tests/e2e/admin-projects.spec.ts`. Exercise watch, short-link, embed, and Shorts formats, including query parameters on valid links. Reject iframe text, non-YouTube hosts, lookalike hosts, and malformed IDs. Check the stored canonical URL and derived ID, thumbnail, field defaults, editing and retry, numeric ordering, status filter, draft preview, and deletion scoped to category.
- [ ] Implement the URL parser and project schema, with exactly the allowed path formats and an 11-character video ID constraint. Keep URL validity separate from remote playability. Canonicalize valid URLs on the server, use plain text for metadata, and follow database-compatible checks for optional year, order, and status.
- [ ] Implement the project actions with `requireAdmin()`, route ID validation, and project/category scoping on every edit or delete. Select the category slug for invalidation. Use deterministic order by saved position, then creation time and ID. Suggest the next position when opening Add Project, and keep any explicit numeric position.
- [ ] Add the category-scoped route and protected read. Show a breadcrumb, category name, total, live title search, status filter, thumbnails and optional years. Use shared category patterns for primary, icon, and destructive actions. Put Preview, Edit, and Delete on the project entry. Scope draft preview to this authenticated page.
- [ ] Implement the shared Add/Edit drawer. Follow the five field groups and exact user-facing placeholders in the design. Use loaded edit data, including video ID and order, and localized feedback when checking a preview. Ignore a stale player result after the URL changes, show readable restriction or unavailable feedback, and provide the canonical watch link. Use YouTube thumbnails for project previews.
- [ ] Implement project deletion confirmation with the project name, pending feedback, and cache refresh. Verify cancellation, repeated clicks, validation failures, and that deleting a project leaves its category and siblings. Run `pnpm exec playwright test tests/e2e/admin-projects.spec.ts`.

### Task 7. Publish projects in the existing portfolio

**Interfaces**

Extend the existing anonymous reads with a category-scoped list supplying public project card data and a detail read keyed by category slug and project ID. Keep public reads on `createPublicSupabase()` and use existing category cache tags with project invalidation scoped to the affected category.

- [ ] Add `tests/e2e/public-projects.spec.ts` to cover published order, hidden drafts and draft parent categories, direct links to invalid or mismatched IDs, cache refresh after mutation, and the legacy link fallback with no published projects. Assert both columns on wide screens and details above the player on phones. Cover empty metadata and the fallback link.
- [ ] Implement category and project reads using narrow projections, stable order, a published parent, and RLS. Validate route parameters and distinguish missing data from query errors. Preserve the current category cover and optional description. Show linked project entries and use the legacy external destination only under the fallback rule in the design.
- [ ] Add `/works/[slug]/projects/[projectId]` and the scoped public detail styles. Use the existing public shells and design treatment. Render optional details only when populated. Use a responsive, lazy player generated from the validated ID, with a descriptive title, scoped permissions, and the direct YouTube link. Handle known player errors with plain feedback. At narrow widths keep the player within the layout and respect its minimum dimensions.
- [ ] Wire project create/edit/publish/delete and category publish/delete/rename to invalidate the affected cached category lists and detail pages. Exercise fresh anonymous requests after the affected actions, including already-primed cache entries. Keep homepage reads and visual behavior in place.
- [ ] Run `pnpm exec playwright test tests/e2e/public-projects.spec.ts tests/e2e/public-read.spec.ts tests/e2e/public-visual.spec.ts tests/e2e/publishing.spec.ts`. Use controlled player fixtures for repeatable UI checks and verify one real playable embed and one restricted or unavailable case separately. Record outcomes independently.

### Task 8. Run acceptance and record evidence

- [ ] Prepare disposable local fixtures with a category containing several projects, draft and published projects, a local thumbnail, and a ready uploaded GIF. Exercise up to ten projects in one category. Preserve all other local data when cleaning up fixture rows, test accounts, and test-created assets.
- [ ] Run the SQL suite, `pnpm exec tsc --noEmit`, `pnpm lint`, and `pnpm build`. Start the production build against the verified local Supabase target and run the applicable Playwright suite against the loopback app. Inspect skips, test counts, and SQL failure summaries. Fix in-scope failures and rerun the affected checks.
- [ ] Check mobile, tablet, and desktop in Agent Browser at representative widths such as 360, 768, and 1440 pixels. Check no horizontal overflow, readable breadcrumbs, touch navigation, focus restoration, scrollable drawers and reachable footers, nested picker use, and dialog actions. Use delayed or failed test responses to verify appropriate skeleton and pending states, values retained after failures, and distinct empty and error states.
- [ ] Compare the original asset inventory and public homepage against the baseline, including hover and reduced-motion paths. Check the staged and working tree diffs for unrelated changes. Confirm that the application delivers all CRUD paths, publishing rules, and upload behavior through their normal entry points.
- [ ] Run acceptance-verify once. Save a short Markdown guide under `docs/qa/` with numbered instructions, expected results, verification status, and remaining manual checks. Record separately the local browser/SQL/build evidence and hosted readiness. Include the baseline version mismatch and any confirmed provider configuration needed. Leave hosted changes, commits, pushes, and deployment for separately authorized work.

## Requirement coverage

| Approved requirement | Tasks and verification |
| --- | --- |
| Inspect current implementation, preserve records and original media, and diagnose upload before fixing | 1, 4, 8. Baseline diff, controlled upload trace, Storage/API checks. |
| Shared CMS visual hierarchy, responsive layouts, states, buttons, and forms | 3–6, 8. Focused browser assertions, delayed responses, and three-width visual review. |
| Login, settings, dashboard, logout, and Homepage configuration removal | 3, 8. Auth and removal specs, direct protected requests, and public homepage comparison. |
| Category cards, counts, filters, creation, edit, publication, and exact-name delete | 2, 5, 8. Category Playwright spec and database cascade assertions with media preservation. |
| Multiple projects per category, one video per project, all approved fields, accessible order, preview, CRUD | 2, 6, 8. Local project fixtures, form tests, role tests, and public ordering checks. |
| Public published-only output, responsive editorial detail, YouTube fallback, legacy links and cache behavior | 2, 7, 8. Anonymous direct requests, seeded cache regression checks, browser layout, and real player verification. |
| Media selection, upload persistence, and retry | 1, 4, 5, 8. Actual Storage requests, metadata and lifecycle checks, no-reload refresh, and both picker sources. |
| Migration compatibility, RLS, and acceptance reporting | 2, 8. Incremental and replay evidence, SQL role tests, focused verification, build and QA guide. |
