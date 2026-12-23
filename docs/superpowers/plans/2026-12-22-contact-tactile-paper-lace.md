# Contact Page Tactile Paper, Fountain Ink & Lace Trim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign `/contact` into a lean, tactile paper-and-ink spread with light gel-pen ink absorbed into Love Exposure's `#BE1C24` crumpled red paper and a deckled cream cotton stationery brief resting over a peeking kraft backing slip, trimmed along the right outer edge with transparent photographic floral scalloped lace.

**Architecture:** Load `Homemade Apple` (`--font-hand-title`) and `La Belle Aurore` (`--font-hand-note`) via `next/font/google` in `app/layout.tsx`, extract a seamless transparent WebP lace strip (`public/portfolio-assets/lace-ribbon.webp`) from the user's supplied lace photo using `sharp`, slim down contact FAQ and placeholder copy in `lib/portfolio/contact.ts`, and rebuild `components/public/contact-view.tsx` + `components/public/contact.module.css` while preserving all EmailJS, Zod, `react-hook-form`, cooldown, honeypot, and heart-cursor behaviors.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS Modules, `next/font/google`, `sharp`, `react-hook-form`, `zod`, `@emailjs/browser`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-contact-tactile-paper-lace-design.md`

**Relevant Skills:** `impeccable` (`craft-floor.md`), `modern-web-guidance`, `acceptance-verify`, `verification-before-completion`.

## Global Constraints

- Scope strictly to `/contact` (plus exposing `--font-hand-title` and `--font-hand-note` CSS variables on `<html>` in `app/layout.tsx`); leave homepage, Works, About, floating sidebar, and Admin CMS untouched.
- Use `pnpm`, `@/` imports, and keep `app/(public)/contact/page.tsx` a Server Component reading published `about_content.profile.email`.
- Maintain WCAG AA+ contrast (`#FBF3E6` on `#BE1C24`, `#1A243A` / `#454D60` / `#8F121A` on `#F5EFE3`), `>= 16px` input font size, `>= 44px` touch targets, `prefers-reduced-motion: reduce`, and zero horizontal overflow at `1200px`, `768px`, and `390px`.
- Preserve EmailJS payload shape `{ from_name, from_email, project_type, message }`, optional service tagging (`"General inquiry"` default), honeypot, 30s cooldown, and `HeartCursor` pause over inputs.

## Review Focus

- **Horizontal overflow from tilted/overhanging layers:** Tilted kraft backing (`+1.9deg`) and right-edge floral lace trim could push `documentElement.scrollWidth > window.innerWidth` on `390px` mobile — pin with Playwright overflow assertions at `1200px`, `768px`, and `390px`.
- **Empty published CMS email:** If Supabase `about_content` returns an empty email, the torn email slip + lace peek + `copy` row must not render an empty paper scrap — keep conditional `{email && (...)}`.
- **SVG filter ID collisions or input lag:** Prefix SVG `<filter>` IDs via `useId()` and apply micro-displacement only to headings/decorative accents, never directly on `<input>`/`<textarea>` elements so typing remains smooth and browser caret rendering stays sharp.
- **Lace transparency over both red and cream paper:** Verify luminance-to-alpha extraction leaves zero dark halo fringes around white floral embroidery and keeps sheer mesh genuinely translucent.
- **Native focus rings & caret visibility:** Theme `caret-color`, `::selection`, and high-contrast `:focus-visible` outlines (`#FFFFFF` on crimson canvas, `#8F121A` inside cream stationery).

---

### Task 1: Generate Transparent Photographic Lace Asset

**Files:**
- Create: `public/portfolio-assets/lace-ribbon.webp`

**Interfaces:**
- Produces: Vertically tileable transparent WebP lace strip (`public/portfolio-assets/lace-ribbon.webp`, scalloped floral edge facing right, `< 60 KB`).

- [ ] **Step 1:** Inspect the source lace PNG dimensions and bounding box via `sharp`.
- [ ] **Step 2:** Process luminance-to-alpha with `sharp` (crop tightly to the lace strip and clean floral repeat period, pure black -> transparent, sheer tulle -> soft translucency, bright embroidery -> warm ivory `#FAF4EC`), writing `public/portfolio-assets/lace-ribbon.webp`.
- [ ] **Step 3:** Inspect the generated WebP metadata/size and visually verify it renders cleanly with zero black halo.

---

### Task 2: Load Handwriting Fonts & Tighten Contact Copy

**Files:**
- Modify: `app/layout.tsx`
- Modify: `lib/portfolio/contact.ts`

**Interfaces:**
- Produces: CSS variables `--font-hand-title` (`Homemade Apple`) and `--font-hand-note` (`La Belle Aurore`) on `<html>`; lean `CONTACT_FAQS`, `CONTACT_SERVICES` placeholders, and `DEFAULT_MESSAGE_PLACEHOLDER`.

- [ ] **Step 1:** Add `Homemade_Apple` and `La_Belle_Aurore` via `next/font/google` in `app/layout.tsx` and append `handTitle.variable`, `handNote.variable` to `<html>`.
- [ ] **Step 2:** Update `CONTACT_SERVICES` placeholders, `DEFAULT_MESSAGE_PLACEHOLDER`, and `CONTACT_FAQS` (`What to include`, `Reply time`, `Next steps`) in `lib/portfolio/contact.ts` to match the approved lean copy while preserving all types, Zod schema, and EmailJS helpers.

---

### Task 3: Rebuild Contact View & Tactile Paper/Lace Styles

**Files:**
- Modify: `components/public/contact-view.tsx`
- Modify: `components/public/contact.module.css`

**Interfaces:**
- Consumes: `--font-hand-title`, `--font-hand-note`, `--font-editorial-serif`, `/portfolio-assets/paper-texture.jpg`, `/portfolio-assets/lace-ribbon.webp`, exports from `@/lib/portfolio/contact`.
- Produces: Tactile `ContactView` implementing all approved spec elements and accessible semantics.

- [ ] **Step 1:** Update `components/public/contact-view.tsx`:
  - Render `useId()`-scoped hidden `<svg>` defs for organic pen-edge micro-displacement (`gelInkFilterId`).
  - Left column: `Contact` heading + hand-drawn SVG underline, concise lead copy, torn cream email slip with matching `lace-ribbon.webp` peek + handwritten `copy`/`copied ✓` ink button (`aria-live="polite"`), 3 lean inked `<details>` FAQs with rotating `+` pen mark, and `aria-hidden="true"` `"write here"` hand-drawn chalk arrow.
  - Right column: `.sheetStack` containing peeking kraft backing slip, stitched outer-edge `lace-ribbon.webp` strip, and main deckled cream cotton sheet with faint inner stitch seam, `Project inquiry` + `1–2 days` header, hand-circled SVG-loop service toggles (`aria-pressed`, `clear` button only when active, zero `"Optional"` / `"Tagged as"` clutter), ruled pen inputs (`Name`, `Email`, `Message`), hand-looped `Send note` button, inline `sent ✓` stamped confirmation + `write another note →` reset, and hand-ruled `role="alert"` fallback.
- [ ] **Step 2:** Rewrite `components/public/contact.module.css`:
  - Over-text crumpled paper crease pass above left-column red-paper text and below raised paper slips/stationery stack.
  - Deckled torn-edge `clip-path` + dual-layer paper fiber grain on cream sheet & email slip, `mix-blend-mode: multiply` blue-black/crimson fountain ink, hand-drawn SVG ink baselines & notebook lines, themed `caret-color` and `::selection`, stitched outer-edge lace placement, mobile containment (`padding-inline` so `scrollWidth <= innerWidth`), high-contrast `:focus-visible`, and `prefers-reduced-motion: reduce`.

---

### Task 4: Update Documentation & Playwright E2E Suite

**Files:**
- Modify: `DESIGN.md`
- Modify: `tests/e2e/contact.spec.ts`
- Modify: `docs/qa/contact-page-acceptance-guide.md`

- [ ] **Step 1:** Update the **Contact page** section in `DESIGN.md` to document the Lean Layered Paper Brief, fountain-pen typography, torn email slip, hand-circled service toggles, and stitched outer-edge lace trim.
- [ ] **Step 2:** Update `tests/e2e/contact.spec.ts` assertions to match the lean copy (`What to include`, `Reply time`, `Send note`, `sent ✓`, `write another note`), assert lace ribbon presence, zero horizontal overflow across `[1200, 768, 390]`, service circle toggling/clearing/placeholders, validation, EmailJS payload + error fallback, and heart-cursor pause over inputs.
- [ ] **Step 3:** Update `docs/qa/contact-page-acceptance-guide.md` per `acceptance-verify`.

---

### Task 5: Build, Visual Inspection & Acceptance Verification

- [ ] **Step 1:** Run `pnpm lint` and `pnpm build` to verify TypeScript, Next.js 16 bundling, and lint cleanliness.
- [ ] **Step 2:** Run Playwright `tests/e2e/contact.spec.ts` and `tests/e2e/public-visual.spec.ts` (and verify rendered desktop + mobile screenshots via Playwright/browser inspection to visually confirm ink absorption, lace transparency, spacing, contrast, and zero overflow).
- [ ] **Step 3:** Fix any visual or test defects found, re-run affected checks, and record final evidence in `docs/qa/contact-page-acceptance-guide.md`.
