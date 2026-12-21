# About Page Portrait Fix & Love Exposure Redesign Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix public `/media/still/[id]` downloads for uploaded About portraits via Supabase Storage RLS and refine the About page layout, portrait alignment, blood-splatter social links, and Admin preview canvas.

**Architecture:** One idempotent Supabase migration updates the `portfolio public downloads` RLS policy on `storage.objects` to match `portfolio admin downloads`'s operation allowlist while preserving `private.public_media_is_referenced`. UI changes stay strictly scoped to `components/public/about-profile.tsx`, `components/public/about.module.css`, and `components/admin/admin.module.css` with zero schema or dependency changes.

**Tech Stack:** Next.js 16, React 19, CSS Modules, Supabase Postgres/Storage RLS, Playwright.

**Spec:** [2026-12-21-about-portrait-and-redesign-design.md](file:///D:/Apps/love-exposure-portfolio/docs/superpowers/specs/2026-12-21-about-portrait-and-redesign-design.md)

## Relevant Skills
- `supabase` — Storage RLS policy migration and verification
- `tailwind-css-patterns` / `better-ui` / `accessibility` — Responsive alignment, tap targets, focus outlines, hover scoping
- `acceptance-verify` / `verification-before-completion` — Post-implementation E2E + live verification

## Global Constraints
- Portrait image stays completely plain (square, frameless, no borders, tape, shadows, or hover transforms).
- Social links use italic `Newsreader` with Love Exposure's `blood-splatter-horizontal.svg` hover and **no** strikethrough (`text-decoration: none`).
- Do not push/apply migrations to remote Supabase without explicit user authorization.
- Keep `44px` minimum tap targets, keyboard `:focus-visible` outlines, and `@media (hover: hover) and (pointer: fine)` scoping for hover splatter.

## Review Focus
- **Uploaded portrait on `/about`:** Anonymous visitor must receive `200 image/jpeg` (not `404`) from `/media/still/[id]` for a published About portrait, while unreferenced/draft uploads remain blocked.
- **No portrait present:** When `portrait` is omitted, `.profile` must collapse to a clean single-column layout without dead grid space.
- **Single vs. multiple social links:** 1 link shows no stray `/` separator; 2–12 links wrap cleanly with `/` separators and no horizontal overflow on 390px mobile.
- **Touch / narrow viewports:** Hover splatter does not stick on touch (`@media (hover: hover) and (pointer: fine)`); mobile stacks portrait above details cleanly.
- **Admin preview parity:** Desktop and Mobile previews in `/admin/about` display `#be1c24` + `paper-texture.jpg` without breaking preview scrolling or clipping content.

---

### Task 1: Fix Public Storage Download Policy Migration

**Files:**
- Create: `supabase/migrations/20261221173000_fix_public_storage_download_policy.sql`
- Verify: `tests/e2e/about.spec.ts` / live `/media/still/[id]` check (once migration is authorized and applied)

**Interfaces:**
- Produces: Updated `portfolio public downloads` policy on `storage.objects` allowing `storage.object.get_authenticated`, `storage.object.info_authenticated`, `object.get_authenticated_info`, and `object.head_authenticated_info` gated by `private.public_media_is_referenced(bucket_id, name)`.

- [ ] **Step 1: Create the migration file**
  Write `supabase/migrations/20261221173000_fix_public_storage_download_policy.sql` dropping and recreating `"portfolio public downloads"` on `storage.objects` for `SELECT TO anon, authenticated` with `storage.allow_any_operation(ARRAY['storage.object.get_authenticated', 'storage.object.info_authenticated', 'object.get_authenticated_info', 'object.head_authenticated_info']) AND private.public_media_is_referenced(bucket_id, name)`.

- [ ] **Step 2: Apply migration (only with user authorization) & verify `/media/still/[id]`**
  If authorized to apply to remote Supabase, apply the migration and verify `GET http://localhost:3000/media/still/d607559a-5e62-44ad-a4da-d6b253f859b2` returns `200` with `Content-Type: image/jpeg`.

---

### Task 2: Refine About Profile Layout, Portrait Alignment, and Blood-Splatter Social Links

**Files:**
- Modify: `components/public/about-profile.tsx`
- Modify: `components/public/about.module.css`
- Modify: `components/admin/admin.module.css`

**Interfaces:**
- Consumes: `AboutProfile` from `@/lib/portfolio/about`
- Produces: `AboutProfileView({ profile, portrait })` with plain aligned portrait, unified `.actions` block (email + social links) inside `.copy`, and paper-textured `.aboutPreview` in admin.

- [ ] **Step 1: Update `components/public/about-profile.tsx`**
  Keep the `<img>` plain (`className={styles.portrait}`), and move the email link + `<ul className={styles.socials} aria-label="Social links">` into a `.actions` wrapper inside `.copy` (rendering `.actions` only when `profile.email || profile.socials.length > 0`). Preserve all existing accessible roles, heading hierarchy, and `target="_blank" rel="noopener noreferrer"`.

- [ ] **Step 2: Update `components/public/about.module.css`**
  - Align `.profile[data-portrait]` with `grid-template-columns: minmax(240px, 340px) minmax(0, 1fr)`, `align-items: start`, and balanced gap `clamp(28px, 5cqi, 64px)` so the square portrait aligns cleanly with the profile details beside it.
  - Keep `.portrait` completely plain (`width: 100%; max-width: 340px; height: auto; aspect-ratio: 1; object-fit: cover; display: block;`) with zero frame, border, shadow, or hover effect.
  - Style `.copy h2` in tight-tracked Helvetica (`letter-spacing: -0.04em; line-height: 1.02;`) and `.roles` in italic `Newsreader` (`var(--font-editorial-serif), Georgia, "Times New Roman", serif`).
  - Style `.email` as inverted white pill (`#8a151a` text, `min-height: 44px`) with subtle `blood-splatter-horizontal.svg` hover overlay under `@media (hover: hover) and (pointer: fine)`.
  - Style `.socials` as slash-separated italic `Newsreader` links (`min-height: 44px`) using Love Exposure's `blood-splatter-horizontal.svg` splatter-through-text + `::after` overlay on hover with `text-decoration: none` (no strikethrough line).
  - At `@container (max-width: 600px)`, stack to 1 column, center the portrait (`max-width: 300px`), and center copy/actions cleanly.

- [ ] **Step 3: Update `.aboutPreview` in `components/admin/admin.module.css`**
  Replace flat `background: #831517;` with `position: relative; isolation: isolate; background: #be1c24;` and a `::before` pseudo-element using `url('/portfolio-assets/paper-texture.jpg') center top / cover no-repeat` with `mix-blend-mode: soft-light; opacity: .55; z-index: -1; pointer-events: none;`.

---

### Task 3: Verification & Acceptance Check

**Files:**
- Test: `tests/e2e/about.spec.ts` (verify existing test still passes; check whether `naturalWidth > 0` assertion can be added cleanly)

- [ ] **Step 1: Run lint & TypeScript/build check**
  Run `pnpm lint` and `pnpm exec tsc --noEmit` — expect 0 errors.

- [ ] **Step 2: Visual & functional browser verification on `/about`**
  Inspect `http://localhost:3000/about` at desktop (1280px) and mobile (390px) viewports via Playwright / browser check to verify:
  - Portrait loads (`naturalWidth > 0` once migration is applied) and aligns cleanly with the details beside it.
  - Portrait has zero frame/border/shadow/enhancement.
  - Social links render in italic `Newsreader` with blood-splatter hover and no strikethrough line.
  - No horizontal overflow or console/network errors.
