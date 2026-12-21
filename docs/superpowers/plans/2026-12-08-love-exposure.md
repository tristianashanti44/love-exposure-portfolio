# Love Exposure Implementation Plan

> **For agentic workers:** Use Superpowers Executing Plans for native execution, or Subagent-Driven Development if selected for execution. Steps use checkboxes. Authorization to execute this plan is separate from authorization to commit or alter the hosted backend.

**Goal:** Deliver the responsive Love Exposure portfolio and a private CMS for publishing homepage content, categories, and media.

**Architecture:** Preserve the root App Router and separate the public and admin shells. Build and review the public visual exploration first, then reuse its renderers with Supabase-backed public reads and protected CMS writes.

**Tech stack:** Installed Next.js 16.5, TypeScript, pnpm, Tailwind CSS, Supabase Auth/Postgres/Storage/SSR, GSAP, shadcn/ui, Radix, React Hook Form, Zod, Sonner, Lucide, and Playwright.

**Spec:** [Approved Love Exposure feature design](../specs/2026-12-08-love-exposure-design.md).

## Global constraints

- Use the existing checkout and preserve staged, unstaged, and untracked user work. Check current assets and tooling at execution time. Any proposed files below are implementation targets.
- Keep Cache Components and existing configuration. Read the installed Next.js guides for Cache Components, proxy, cookies, Server Actions, route handlers, and links. Follow CodeGraph and Graphify guidance in `AGENTS.md`.
- Use Helvetica, `#be1c24`, `Logo.png`, and the original `GoldFishGIF.gif` for the public visual exploration. The CMS has its own neutral light styling.
- Keep `.env.local` intact. Start local verification with an explicit local environment and a loopback Supabase URL, and fail test setup when the target is nonlocal. Use generated local-only test credentials.
- Keep credentials out of files, command output, browser reports, and commits. The owner provisions the hosted administrator after separate approval. Hosted writes, commits, pushing, and deployment require their own authorization.
- Review `DESIGN.md` and relevant skill guidance before UI work. Pause after Task 1 for visual approval before editing `DESIGN.md` or continuing implementation.

## Relevant skills

Use acceptance-verify once after the complete local implementation. Use Agent Browser for visual exploration and Playwright for repeatable browser checks. Apply Supabase and Supabase Postgres Best Practices to database work, React Best Practices to app work, and the project UI routing guidance to shadcn and GSAP work. Use the relevant verification and debugging skills when running gates or diagnosing failures.

## Review focus

| Failure case | Owner and verification |
| --- | --- |
| A rollover GIF loads on touch or with reduced motion, or Escape leaves focus behind the menu | Task 1 checks network requests, touch activation, and focus restoration. |
| A disabled admin retains an existing session or public callers see hidden fields | Tasks 2 and 3 test the roles directly and through protected routes, including existing cookies. |
| Upload completion, deletion, and category attachment overlap | Tasks 2 and 4 verify the database lock and state transition plus recoverable cleanup in the CMS. |
| A stale cached page or direct media URL remains publicly available after unpublishing | Tasks 4 and 7 check fresh anonymous requests, retired slug and media URLs, and a new browser context under the production server. |
| A failed save resets inputs or navigating away discards a dirty form | Task 5 exercises failed save, client navigation, browser Back, and reload. |

## File and interface map

| Area | Main files and contracts |
| --- | --- |
| Public shell | Move the root page to `app/(public)/page.tsx`. Add `app/(public)/layout.tsx`, `app/(public)/works/[slug]/page.tsx`, public loading/error/404 boundaries, and `components/public/{public-nav,home-view,hero,works-gallery}.tsx`. Keep `app/layout.tsx` and global CSS neutral. |
| Shared content | `lib/portfolio/{types,local-assets,public-content,validation,revalidation}.ts`. Resolve media to a view model containing URL, image kind, optional dimensions, and alt text. `HomeView` consumes a view model, so the visual fixture, real public query, and in-editor preview use the same presentation. |
| Database and authorization | CLI-generated migrations under `supabase/migrations/`, role and lifecycle tests in `supabase/tests/portfolio.test.sql`, `lib/supabase/{browser,server,public}.ts`, root `proxy.ts`, and `lib/admin/auth.ts`. `requireAdmin()` supplies the verified profile and user-scoped client. |
| Admin | `app/admin/login/page.tsx` and `app/admin/(protected)/` contain the protected layout and dashboard, homepage, categories, media, and settings routes. Put editors and pickers in `components/admin/` and server validation, reads, and mutations in focused modules under `lib/admin/`. |
| Media delivery | `app/media/[kind]/[id]/route.ts` streams public uploads. `app/admin/(protected)/media/file/[kind]/[id]/route.ts` checks the admin session before streaming previews. The application resolves `kind` and the opaque media ID to a fixed bucket and object naming convention. Never accept raw bucket names or arbitrary storage paths from a request. |
| Browser verification | `playwright.config.ts` and focused specs in `tests/e2e/`. Keep visual fixture data confined to the first review build or the test runner. |

### Task 1. Build and review the homepage exploration

- [ ] Verify the current file paths from the approved initial-content mapping. Add a curated manifest with display name, local path, kind, and known dimensions. Deduplicate picker entries for the masthead, preserve the existing artwork, and derive a static frame from the original goldfish for pause and reduced motion.
- [ ] Write `tests/e2e/public-visual.spec.ts` for the landmarks, sidebar entries, mobile menu and focus, three/two/one-column layouts at representative widths, touch navigation, and GIF request behavior. Run `pnpm exec playwright test tests/e2e/public-visual.spec.ts` and confirm the assertions encounter the starter page before implementation.
- [ ] Build the public shell, hero, gallery, focus and mobile menu handling, scoped motion, and a minimal category page using the temporary review fixture. Make unavailable labels noninteractive. Preserve the approved reference destinations and cover assignments. Make the hero pause work with the actual GIF and keep static fallbacks visible when media is unavailable.
- [ ] Rerun the focused Playwright spec, inspect desktop and mobile with Agent Browser, and hand over a verified local preview. Include composition, keyboard interaction, touch, crop, GIF pause, and reduced motion in the review.
- [ ] **User review checkpoint.** After approval, incorporate visual corrections and finalize the relevant public design guidance in `DESIGN.md`. Then continue with the remaining tasks. Remove the running app's review fixture when Task 7 connects public data.

### Task 2. Establish schema and transactional access rules

- [ ] Verify local CLI and Docker availability, select the installed or available compatible tooling through its help output, and start a local instance for this checkout. Use the CLI-generated migration filenames. Confirm the target before schema changes.
- [ ] Add role tests in `supabase/tests/portfolio.test.sql` for anonymous, authenticated non-admin, inactive admin, and active admin. Cover the singleton, duplicate slug, unknown upload FK, invalid media kind, publication conditions, hidden homepage projection, allowlist writes, and deterministic ordering. Run the tests against the local baseline to capture the missing behavior.
- [ ] Create the four approved tables and the singleton defaults. Use mutually exclusive local and uploaded columns, typed constraints, FK checks, and indexes for references and public ordering. Publishing requires a still cover. Verify assets in the application manifest at save time. Protect raw homepage settings and media inventory, exposing a narrow public homepage projection and only published category rows. Keep privileged helper functions out of the exposed schema with qualified object names and scoped grants.
- [ ] Add atomic append and move operations with one consistent ordering and lock strategy. Define upload lifecycle transitions as `uploading → ready → cleanup_pending`, with failed or abandoned uploads eligible for cleanup. Serialize attachment and cleanup reservation on the same media row and check references from all category and homepage slots.
- [ ] Create private buckets `portfolio-assets` and `portfolio-animations` with the approved 10 MiB cap and per-bucket MIME restrictions. Grant allowed object operations only for the relevant lifecycle state and active admin. Grant anonymous object downloads only for a ready upload referenced by published content, using operation-specific policy filters. Cover denial of anonymous listing, signing, and writes. Verify exact Storage operation names against the local runtime and official docs.
- [ ] Run the SQL suite with a passing assertion count and zero failures. Exercise the Storage endpoints through the actual local API as well as testing database predicates. Include competing attachment and cleanup, failed cleanup retry, and an existing disabled session in verification. Verify fresh local migration replay and generated database types before proceeding.

### Task 3. Protect the CMS shell and account workflow

- [ ] Add `tests/e2e/admin-auth.spec.ts` for login, logout, direct signed-out navigation, authenticated non-admin denial, inactive allowlist denial with an existing session, desktop and mobile navigation, and account actions. Run it before introducing the routes to establish the missing paths.
- [ ] Create the server, browser, and anonymous Supabase clients. Refresh admin sessions in `proxy.ts` and forward SSR cookie and cache-control headers. Keep anonymous reads independent of admin cookies. Implement `requireAdmin()` against verified identity and the live allowlist. Check protected pages, server actions, and admin Route Handlers at their entry points. Accept safe local redirects only.
- [ ] Add login/logout, protected layout, desktop sidebar, mobile drawer, breadcrumbs, account menu, View Website, and read-only Settings. Add only the shadcn primitives used by these routes. Fetch real total, published, draft, and ready-upload counts for Overview with loading, empty, and failure behavior. Keep auth forms and status copy free of raw backend errors.
- [ ] Run `pnpm exec playwright test tests/e2e/admin-auth.spec.ts`. Check rendered admin data and refreshed-session responses for private cache behavior and test unauthenticated access to each protected entry point.

### Task 4. Implement the shared Media Library and upload workflow

- [ ] Add `tests/e2e/admin-media.spec.ts` for picking local assets, upload success for still and GIF, oversized and invalid files, failed validation and cleanup retry, protected previews, and safe deletion or replacement. Exercise public Storage reads for unauthorized objects in a separate request context.
- [ ] Add the media inventory, picker, upload drop zone, status and retry behavior in `components/admin/`, backed by `lib/admin/media.ts`. Reserve an upload with a unique path before sending bytes directly to Storage using the existing browser session. A protected finalization action inspects stored size and content, records dimensions when available, and marks the row ready. Keep database checks for object existence and bucket/type metadata at the state transition. Protect file responses with an allowlisted content type and `nosniff`.
- [ ] Use one picker for local and uploaded media. Apply slot filters for still thumbnail, GIF rollover, and either for the hero. Support alt text edits on uploads. Confirm removal, reserve the unreferenced file through Task 2's transaction, remove using Storage, and retain retryable cleanup state if removal or acknowledgement fails.
- [ ] Implement the media delivery routes in the file map. Use the anonymous client and Storage download RLS for public uploads and an authorized session for preview. Avoid shared caching for bytes whose publication is checked on a fresh request. Ensure an unknown or ineligible public media ID produces 404. Verify the permission model directly and rerun `pnpm exec playwright test tests/e2e/admin-media.spec.ts`.

### Task 5. Connect the Homepage editor

- [ ] Add `tests/e2e/admin-homepage.spec.ts` for saving the approved defaults and edits, CTA pairing and safe URLs, picker and clear behavior, dirty form navigation, preview isolation, success, and failed save recovery.
- [ ] Build `app/admin/(protected)/homepage/page.tsx`, `components/admin/homepage-editor.tsx`, and `lib/admin/homepage.ts`. Use React Hook Form, Zod, and the shared picker. **Hero media** edits the backdrop and leaves the masthead in the layout. Seed Love Exposure and Works with the original fish backdrop, empty description and CTA, and visible sections.
- [ ] Preview current form values with the shared renderer inside the authenticated editor. Keep the form dirty until save succeeds. Warn before in-app navigation and browser exits when there are changes. Verify browser Back separately from reload, and preserve entered values on validation or persistence errors.
- [ ] Save through a protected action that validates the proposed media references and fields. Trigger public-tag invalidation only after success, with Task 7 providing the complete public read path. Rerun the homepage spec and confirm saved values survive reload.

### Task 6. Connect category management

- [ ] Add `tests/e2e/admin-categories.spec.ts` covering draft creation, manual slug edits, uniqueness, publish validation, slug warning, search, filtering, reordering, publish toggle, and confirmed deletion. Include replacement preserving the previously selected upload.
- [ ] Build the category list and dedicated `categories/new` and `categories/[id]/edit` pages, backed by `lib/admin/categories.ts`. Expose page URLs, publish status, and display order in the UI. Keep the slug suggested until manual edit. Keep ordering actions on the full list. Use database transactions to serialize append and move.
- [ ] Validate publication and source/kind again at the server boundary. Validate optional project destinations as HTTPS without fetching the submitted URL. Map uniqueness and other expected errors to field-level or actionable messages. Trigger invalidation after successful writes.
- [ ] Rerun the category spec and SQL constraints. Exercise save, publish, move, unpublish, and delete against local Supabase using the normal CMS entry points.

### Task 7. Connect public reads and verify the full local milestone

- [ ] Add `tests/e2e/publishing.spec.ts` for the complete CMS-to-public journey. Assert saved order, visible-only homepage fields, local and uploaded covers, public media denial after its last publication reference is removed, and new, changed, draft, deleted, and unknown slugs using an anonymous context.
- [ ] Replace the review fixture in the public routes with anonymous server reads from `lib/portfolio/public-content.ts`. Keep the loading shell independent of a working backend during build. Make runtime slug resolution work for newly created categories. Decide category existence before streaming starts, following the installed Next.js status-code guide, and assert the HTTP 404 status for direct requests to draft, unknown, deleted, and retired slugs. Propagate unexpected fetch failures to the public error boundary. Test the empty gallery separately.
- [ ] Tag homepage and category reads using the installed Cache Components APIs. Use `updateTag` in successful Server Actions and path invalidation where needed for the gallery and old/new detail URLs. Verify that shared public requests remain anonymous even when an admin visits the homepage. Verify private previews and public media access independently from the cached page HTML.
- [ ] In the approved order, create the seven initial categories through the CMS with the approved asset mappings and existing project URLs. Verify publishing and edits in a second browser context under fresh production-server requests. Check mobile interaction, focus, responsive columns, contrast, animation pause, and reduced motion after connecting real data.
- [ ] Run `pnpm exec tsc --noEmit --incremental false`, `pnpm lint`, and `pnpm build` against the local setup. Run the SQL suites again, play the focused browser suite against the built app, and inspect browser bundles for privileged data. Run `graphify update .` after code changes per repository guidance. Use acceptance-verify to record actual results, a short manual verification guide, and any remaining gaps.

### Hosted rollout checkpoint

Keep this checkpoint pending separate authorization after local acceptance. Obtain privileged read-only inventory of the existing hosted target's schema, grants, RLS, buckets, and Auth. Reconcile against the approved migrations and prepare the additive setup for review. After authorization, the owner provisions the requested Auth account outside the repo, links the active allowlist profile, and disables public signup. Populate the seven launch categories through the CMS on the approved backend and verify the administrator-to-public flow there. Hosting and deployment are a separate phase.

## Spec coverage

| Approved design section | Implementation and proof |
| --- | --- |
| Public experience and initial assets | Tasks 1 and 7. Visual checkpoint, responsive behavior, motion, dynamic published data, category routes, revalidation. |
| CMS shell and overview | Task 3. Sign-in, access, settings, account navigation, and real counts. |
| Homepage and category management | Tasks 5–7. Validation, preview, dirty-state protection, publishing, ordering, and verified public updates. |
| Media and storage | Tasks 2, 4, and 7. Curated manifest, upload and preview, safe replacement and removal, lifecycle, and public file authorization. |
| Auth, migrations, data, and cache boundaries | Tasks 2, 3, and 7. Local SQL and API checks, server-side profile gates, and anonymous cache isolation. |
| Acceptance and release boundary | Task 7 and the hosted rollout checkpoint. Local evidence first and a separate hosted change approval. |
