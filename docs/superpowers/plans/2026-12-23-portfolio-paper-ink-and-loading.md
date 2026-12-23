# Portfolio-Wide Paper, Fountain Ink, Lace Trim & Creative Loading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or superpowers:subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify Love Exposure's entire public portfolio (`/`, `/about`, `/works/[slug]`, `/works/[slug]/projects/[projectId]`, and `PublicShell`) with the approved crumpled paper, fountain-pen ink, and stitched floral lace system, replace generic public route skeletons with the **Ink & Lace Slip** loader, and introduce a once-per-session **First-Time Entry Gate** featuring the adapted, optimized Uiverse **Notebook Button [Rustic]**.

**Architecture:** Promote the fixed crumpled paper base and global over-ink crease pass into `app/globals.css` (auto-hidden over full-bleed `.category-background` GIFs, removing Contact's duplicate overlay), build three focused public components (`EntryGate`, `InkLaceLoader`, and `AboutEmailSlip`), restyle `AboutProfileView`, `Gallery` (`works-gallery.tsx`), `Category` (`app/(public)/works/[slug]/page.tsx`), and `ProjectDetails` (`project-details.tsx`) using the existing `Homemade Apple`, `La Belle Aurore`, `Newsreader`, `paper-texture.jpg`, and `lace-ribbon.webp` assets, and update `DESIGN.md`, Playwright E2E specs, and acceptance QA docs.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, CSS Modules + `app/globals.css`, `next/font/google` (`--font-hand-title`, `--font-hand-note`, `--font-editorial-serif`), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-portfolio-paper-ink-and-loading-design.md`

**Relevant Skills:** `impeccable` (`craft-floor.md`), `modern-web-guidance`, `acceptance-verify`, `verification-before-completion`.

## Global Constraints

- Scope strictly to public portfolio routes and shared public styles; leave Admin CMS, Admin login, and `AdminPageSkeleton` untouched.
- Keep the existing clean 3-link sidebar structure (`Works`, `About`, `Contact` + `All Works` back link on `/works/...`) without re-adding removed brand/footnote text.
- Preserve the iconic homepage Goldfish animated backdrop, cutout `Logo.png`, and `30px` line-through `Love Exposure` hero `<h1>`.
- Preserve Uiverse.io credit comment (`Notebook Button [Rustic]` by AatreyuShau, `https://uiverse.io/AatreyuShau/brown-baboon-8`) at the top of the Entry Gate component and CSS Module, optimize SVG `feTurbulence` to `numOctaves="2"` with stepped stop-motion boil (`steps(2, end)`), and scope filter IDs with `useId()`.
- Maintain WCAG AA+ contrast (`#FBF3E6` on `#BE1C24`, `#1A243A` / `#454D60` / `#8F121A` on `#F5EFE3`), visible `:focus-visible` outlines, `prefers-reduced-motion: reduce`, and zero horizontal overflow (`scrollWidth <= innerWidth`) at `1200px`, `768px`, and `390px`.

## Review Focus

- **SSR hydration & flicker on First-Time Entry Gate:** Do not render the Entry Gate during SSR (so crawlers and non-JS views see real content and React never hits hydration mismatches), and mount it cleanly in a client effect when `sessionStorage.getItem("love-exposure:entered") !== "1"` while guarding restricted `sessionStorage` access with `try/catch`.
- **Pink tint from `paper-texture.jpg` inside cream surfaces:** Always pair `/portfolio-assets/paper-texture.jpg` inside cream/kraft paper layers (`#F5EFE3`, `#F4ECE0`, `#D8C6A8`) with `filter: grayscale(1) brightness(1.18) contrast(1.06)` so the red-tinted texture never turns archival cream paper pink.
- **`.public-shell button { font: inherit; }` specificity trap:** Ensure all buttons inside Entry Gate, About email slip, and public views use high-enough CSS specificity (`.gate .rusticButton`, `.page .copyButton`, etc.) so handwritten fonts never fall back to Helvetica.
- **Horizontal overflow from tilted kraft prints & About portrait lace:** Constrain `.work-print-stack`, `.portraitStack`, and `.gateStack` with adequate horizontal padding/clipping so `documentElement.scrollWidth <= window.innerWidth` at `1200px`, `768px`, and `390px`.
- **Existing Playwright assertions & Admin previews:** Ensure `HomeView` skips `EntryGate` when `embedded = true`, `AboutProfileView` renders cleanly in Admin desktop/mobile preview, `CAT-01` keeps `border-top-width: 1px` on stacked project articles, and `public-visual.spec.ts` / `contact.spec.ts` seed `love-exposure:entered=1` for post-entry scenarios alongside dedicated Entry Gate tests.

---

### Task 1: Global Crumpled Paper Canvas, Over-Ink Crease Pass & Sidebar Active Ink

**Files:**
- Modify: `app/globals.css`
- Modify: `components/public/contact-view.tsx`
- Modify: `components/public/contact.module.css`

**Interfaces:**
- Produces: Fixed crisp `.public-shell::before` paper canvas, global `.public-shell::after` over-ink crease pass (disabled when `.public-shell:has(.category-background)`), elevated z-index contract (`sidebar: 15`, `mobile-header: 15`, `mobile-menu: 25`), handwritten active sidebar/mobile-menu link underline, and `La Belle Aurore` closing footer.

- [ ] **Step 1:** Update `.public-shell::before` to `position: fixed; inset: 0;` and add `.public-shell::after` (`position: fixed; inset: 0; z-index: 6; pointer-events: none; mix-blend-mode: soft-light; opacity: 0.30;`, hidden via `.public-shell:has(.category-background)::after { opacity: 0; }`).
- [ ] **Step 2:** Remove the now-redundant `.creaseOverlay` element/rule from `components/public/contact-view.tsx` and `components/public/contact.module.css` so Contact uses the exact same global crease pass without double-darkening.
- [ ] **Step 3:** Update `.sidebar`, `.mobile-header`, `.mobile-menu`, active `nav a[aria-current="page"]` (handwritten `La Belle Aurore` + bone-cream hand-drawn SVG underline), and `.public-shell footer` in `app/globals.css`, keeping existing `width: 200px`, `border-right: 0`, left-edge scrims, and blood-splatter hover intact.

---

### Task 2: First-Time Entry Gate (`Notebook Button [Rustic]` Adapted & Optimized)

**Files:**
- Create: `components/public/entry-gate.tsx`
- Create: `components/public/entry-gate.module.css`
- Modify: `components/public/home-view.tsx`

**Interfaces:**
- Produces: `<EntryGate />` client component (`sessionStorage` key `"love-exposure:entered"`) mounted inside `HomeView` only when `!embedded`.

- [ ] **Step 1:** Create `components/public/entry-gate.tsx` with the required Uiverse.io credit comment at top, `useId()`-scoped optimized SVG filters (`numOctaves="2"`, `scale="2.2"` / `4`), `role="dialog" aria-modal="true" aria-label="Enter Love Exposure"`, `Escape` key dismissal, body scroll lock while visible, cream cotton folio + kraft backing + stitched `lace-ribbon.webp`, and the adapted `PRESS ME` rustic button (with original curly arrow SVG & highlighter scribble SVG).
- [ ] **Step 2:** Create `components/public/entry-gate.module.css` with credit comment, crumpled red paper curtain (`z-index: 40`), grayscale-neutralized cotton/kraft paper textures, crimson watercolor highlight (`rgba(190, 28, 36, 0.34)` → active `rgba(26, 36, 58, 0.34)`), stepped stop-motion boil (`steps(2, end)`), hover `-15deg` / active `-135deg` curly arrow transforms, upward paper-peel exit animation, and `prefers-reduced-motion: reduce` handling.
- [ ] **Step 3:** Render `{!embedded && <EntryGate />}` inside `components/public/home-view.tsx`.

---

### Task 3: Creative Route Loader — Ink & Lace Slip

**Files:**
- Create: `components/public/ink-lace-loader.tsx`
- Create: `components/public/ink-lace-loader.module.css`
- Modify: `components/page-skeleton.tsx`

**Interfaces:**
- Produces: `<InkLaceLoader variant?: "about" | "contact" | "category" label?: string />` delegated to by `PublicPageSkeleton` so `app/(public)/about/loading.tsx`, `app/(public)/contact/loading.tsx`, and `app/(public)/works/[slug]/loading.tsx` all render the tactile Ink & Lace Slip while `AdminPageSkeleton` remains untouched.

- [ ] **Step 1:** Create `components/public/ink-lace-loader.tsx` and `components/public/ink-lace-loader.module.css` rendering the centered torn cream slip (`#F5EFE3`, grayscale paper grain) over a peeking kraft slip (`#D8C6A8`) + right-edge `lace-ribbon.webp`, looping crimson SVG fountain-pen calligraphy flourish (`stroke-dashoffset`, static under reduced motion), and `La Belle Aurore` route caption (`"opening about…"`, `"opening contact…"`, `"turning the page…"`) with `role="status" aria-busy="true" aria-label={label}`.
- [ ] **Step 2:** Update `PublicPageSkeleton` in `components/page-skeleton.tsx` to return `<InkLaceLoader variant={variant} label={label} />` (removing unused `PublicBar` while keeping `AdminPageSkeleton` completely unchanged).

---

### Task 4: About Page — Option A (Heirloom Portrait Print + Ink-on-Red Bio)

**Files:**
- Create: `components/public/about-email-slip.tsx`
- Modify: `components/public/about-profile.tsx`
- Modify: `components/public/about.module.css`

**Interfaces:**
- Consumes: `AboutProfile`, `/portfolio-assets/paper-texture.jpg`, `/portfolio-assets/lace-ribbon.webp`, `--font-hand-title`, `--font-hand-note`, `--font-editorial-serif`.
- Produces: Tactile `AboutProfileView` with Heirloom Portrait Print (matte cream border, peeking kraft backing, stitched right-edge lace trim), ink-on-red bio, `AboutEmailSlip` (torn cream slip + lace peek + `copy`/`copied ✓` ink button), and inked social links.

- [ ] **Step 1:** Create `components/public/about-email-slip.tsx` (`"use client"`) implementing the torn cream email slip (`mailto:`), delicate right-edge lace peek, and handwritten `copy` / `copied ✓` clipboard button with `aria-live="polite"`.
- [ ] **Step 2:** Update `components/public/about-profile.tsx` to add the hand-drawn SVG underline beneath `<h1>About</h1>`, wrap the portrait in `.portraitStack` (kraft backing + stitched lace trim + matte archival cream print frame), and render `<AboutEmailSlip email={profile.email} />`.
- [ ] **Step 3:** Update `components/public/about.module.css` with bone-cream `Homemade Apple` headings, ink-absorbed `Newsreader` bio, grayscale-neutralized paper grain on portrait print/kraft/email slip, `La Belle Aurore` dashed-underline social links, high-contrast focus rings, `prefers-reduced-motion`, and mobile containment (`padding-inline` so `scrollWidth <= 390`).

---

### Task 5: Works Gallery (Option B: Layered Kraft-Backed Prints) & Category / Project Detail Pages

**Files:**
- Modify: `components/public/works-gallery.tsx`
- Modify: `components/public/home-view.tsx`
- Modify: `app/(public)/works/[slug]/page.tsx`
- Modify: `components/public/project-details.tsx`
- Modify: `app/globals.css`

**Interfaces:**
- Produces: Kraft-backed layered photo prints with hover straightening & hand-drawn ink strike-through captions on `/`; handwritten category & project titles, hand-circled ink jump/category links (zero SaaS pills), hand-dashed `1px` project dividers, matte archival framed YouTube embeds & detail covers, hand-looped `Watch on YouTube` / `View Projects` ink links, and handwritten prev/next nav on `/works/[slug]` & `/works/[slug]/projects/[projectId]`.

- [ ] **Step 1:** Update `components/public/home-view.tsx` (add hand-drawn SVG underline under `<h2>{content.worksHeading}</h2>`) and `components/public/works-gallery.tsx` (wrap `.cover` in `.work-print-stack` containing `.work-backing` + `.work-frame` while keeping `.work-card > span` direct child selector and lazy hover rollover behavior intact).
- [ ] **Step 2:** Update `app/(public)/works/[slug]/page.tsx` and `components/public/project-details.tsx` to add hand-drawn underline SVG under category `<h1>`, hand-drawn pen-loop SVGs inside `.category-pill` jump/category links and `.project-link` (`Watch on YouTube` / `View Projects`), and `.media-print-frame` wrapper around `.youtube-player` & `.detail-cover`.
- [ ] **Step 3:** Update Works, Category, and Project CSS rules in `app/globals.css` for layered kraft-backed prints (alternating tilt straightening on hover, zero overflow), bone-cream `Homemade Apple` / `La Belle Aurore` / `Newsreader` hierarchy, hand-drawn hover strike-through on `.work-card:hover > span`, hand-circled ink links replacing rounded pills, `border-top: 1px dashed rgba(251, 243, 230, 0.42)` between projects, matte framed media players, and full `prefers-reduced-motion: reduce` support.

---

### Task 6: Update `DESIGN.md`, Playwright E2E Suite & Acceptance Verification

**Files:**
- Modify: `DESIGN.md`
- Create: `tests/e2e/entry-gate.spec.ts`
- Modify: `tests/e2e/public-visual.spec.ts`
- Modify: `tests/e2e/contact.spec.ts`
- Create: `docs/qa/portfolio-paper-ink-acceptance-guide.md`

- [ ] **Step 1:** Update `DESIGN.md` (Typography, Layout, Shapes, Masthead & Navigation, Works Category Cover, Media Page, About, Entry Gate & Loading) to document the unified tactile paper, fountain-ink, and floral lace design system.
- [ ] **Step 2:** Create `tests/e2e/entry-gate.spec.ts` verifying:
  - `GATE-01`: First visit to `/` displays the `"Enter Love Exposure"` dialog with `PRESS ME`, clicking `PRESS ME` dismisses it and persists `sessionStorage`, and reloading `/` skips the gate.
  - `GATE-02`: Pressing `Escape` dismisses the Entry Gate cleanly and respects `prefers-reduced-motion: reduce`.
  - `LOAD-01`: Direct verification that `InkLaceLoader` renders without generic skeleton bars (plus zero console errors and zero horizontal overflow across `/`, `/about`, `/works/music-videos`, and `/contact` at `1200px` and `390px`).
- [ ] **Step 3:** Update `tests/e2e/public-visual.spec.ts` and `tests/e2e/contact.spec.ts` to seed `love-exposure:entered=1` in post-entry navigation scenarios and align sidebar/hover assertions with the approved ink-and-paper typography.
- [ ] **Step 4:** Run ESLint on all modified/created files, `pnpm build` (with TypeScript), full public Playwright E2E suite (`entry-gate.spec.ts`, `contact.spec.ts`, `heart-cursor.spec.ts`, `public-visual.spec.ts`), and inspect live desktop (`1200×900`) & mobile (`390×844`) screenshots of Entry Gate, `/`, `/about`, and `/works/music-videos`, fixing any visual defects found and recording final results in `docs/qa/portfolio-paper-ink-acceptance-guide.md`.
