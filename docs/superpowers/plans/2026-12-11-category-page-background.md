# Category Page Background Implementation Plan

> **For agentic workers:** Use executing-plans to implement the approved plan task by task.

**Goal** — Allow admins to choose an animated background for a category detail page.

**Architecture** — Extend the category's existing media model and editor, then render a decorative layer on the category route. Reuse the protected thumbnail transformation for optimized first frames and enforce public media visibility on public requests.

**Tech stack** — Next.js, React, Supabase Postgres and Storage, Sharp, Playwright.

**Spec** — [Category page background design](../specs/2026-12-11-category-page-background-design.md)

## Relevant skills

Use Supabase and migration for schema and access rules, React best practices for the motion component, and acceptance-verify for integrated checks. Read the installed Next.js route handler and revalidation guides before changing those entry points.

## Task 1 — Persist the selection and enforce access

- [ ] Add a forward migration under `supabase/migrations/` with nullable `background_local_path` and `background_media_id`. Add the single-source check, media foreign key and reference index. Extend the existing category media validation and category append RPC so creation writes the background atomically with the other fields. Preserve existing append callers while adding nullable defaults.
- [ ] Update the upload lifecycle guards, removal checks, Storage read policy and `public_media_assets` view to account for background references. A ready GIF referenced only by drafts must stay private. Preserve independent visibility when the same upload already has a public reference elsewhere.
- [ ] Add the background projection to `public_categories` and regenerate `lib/supabase/database.types.ts`. Test fresh migration and upgrade with existing categories. Extend `supabase/tests/portfolio.test.sql` to verify mixed-source rejection, wrong-kind and non-ready rejection, published versus draft visibility, and removal protection.

## Task 2 — Edit the background in the CMS

- [ ] Extend `lib/portfolio/editor-fields.ts`, `lib/admin/categories.ts`, and the empty defaults in `components/admin/category-list.tsx` with a `background` selection. Resolve picker values through the existing media helpers, pass the two source columns through create and update, and revalidate the category after saves.
- [ ] Add a **Page background** field to `components/admin/category-editor.tsx` using the existing GIF MediaPicker. Verify that create and edit display the still preview, saving persists it, and cancelling or clearing follows the established editor behavior.

## Task 3 — Render the optimized category background

- [ ] Extend the category detail read in `lib/portfolio/public-content.ts` and the view types in `lib/portfolio/types.ts`. Keep background fields out of the homepage and individual project projections. Model the backdrop as its animation and first-frame URLs.
- [ ] Extract first-frame WebP conversion from `app/admin/(protected)/media/preview/route.ts` and reuse it in a public preview route under `app/media/`. Use an allowlisted library path or an upload that passes the existing public GIF lookup. Bound the public still to 1440 × 900 without upscaling. Ensure any cache policy preserves the visibility checks when a category is unpublished.
- [ ] Add the decorative background layer to `app/(public)/works/[slug]/page.tsx`. Render the still first, then request the GIF after the still settles and the client confirms motion is allowed. Use a viewport-cover crop and the 30% scrim. On image errors, keep the still or the existing canvas. Exclude the layer from pointer interaction and the accessibility tree.

## Task 4 — Verify end to end

- [ ] Run focused lint and TypeScript checks, then the local database tests. Run existing media, publishing, and public category checks with the local stack.
- [ ] Add focused Playwright coverage for selecting and clearing a backdrop and verifying the public result. Check regular and reduced motion by observing image requests, including that a reduced-motion visit requests only the still. Verify that the layer appears on direct and Works-link navigation, and that the page stays readable when either image fails.
- [ ] Run acceptance-verify once and record evidence and any remaining manual checks in a short QA guide. Apply the schema before deploying code that reads the new fields. Obtain authorization before any production migration or deployment.
