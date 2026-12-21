# Editorial Floating Sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the boxed red desktop sidebar with a minimal, borderless editorial serif floating rail across the public portfolio, unclip homepage and category backdrops to true full-bleed behind the rail, and prune unimplemented navigation items (`Process`, `Gear`, `Workspace`).

**Architecture:** Load the `Newsreader` optical serif in the root layout as `--font-editorial-serif`, simplify `PublicShell` navigation to the 3 live links plus a subtle contextual footnote, and switch `.public-content` from `margin-left: 224px` to `padding-left: 200px` so `.category-background` and `.home-backdrop` paint edge-to-edge (`0 → 100vw`) behind a CSS `:has(...)`-driven soft edge scrim.

**Tech Stack:** Next.js App Router (`next/font/google`), React 19, CSS (`app/globals.css`), Playwright E2E.

**Spec:** [Editorial floating sidebar design](../specs/2026-12-21-editorial-floating-sidebar-design.md)

## Relevant Skills

- `impeccable` (and `reference/craft-floor.md`) for visual craft, contrast, and rendered verification.
- `vercel-react-best-practices` for clean Next.js/React Server & Client Component boundaries.
- `accessibility` for focus visibility, contrast over bright GIF frames, and mobile dialog focus trapping.
- `acceptance-verify` for final requirements audit and QA guide generation.

## Global Constraints

- Preserve Love Exposure's Helvetica body/hero/card typography (`DESIGN.md`); apply editorial serif (`var(--font-editorial-serif), Georgia, "Times New Roman", serif`) to the floating sidebar rail and mobile navigation links.
- Keep desktop breakpoint at `> 932px` and mobile header/dialog at `<= 932px`.
- Keep `.sidebar` and `.sidebar a` selectors intact so `HeartCursor` and existing Playwright hooks keep working.
- Keep `prefers-reduced-motion: reduce` behavior intact for backdrop stills, hover splatters, and animations.
- Do not commit, push, or deploy without explicit user authorization.

## Review Focus

- **Hover splatter visibility:** `.public-shell nav a:hover` uses `background-clip: text; color: transparent` with `--splat-label-fill`; ensure `--splat-label-fill` resolves to crisp white (`linear-gradient(#ffffff, #ffffff)`) on `.sidebar` so hovered serif links remain clearly legible instead of turning transparent or showing paper texture.
- **Pointer passthrough on wider edge scrim:** `.sidebar::before` extends to `280px` (`80px` beyond the `200px` rail); it must set `pointer-events: none` so clicks, text selection, and `HeartCursor` over adjacent content are never blocked.
- **Embedded homepage preview safety:** Scope the `-200px` left full-bleed shift strictly to `.public-content > .home-view > .home-backdrop` (above `932px`) so embedded `HomeView` previews outside `.public-content` are unaffected.
- **Conditional edge scrim:** `/about` and categories without `.category-background` must keep `.sidebar::before` at `opacity: 0` (no dark wash over flat red), while `/` with `.home-backdrop` and categories with `.category-background` activate their tailored left vignettes.
- **Mobile menu parity & focus trap:** Removing `Process`, `Gear`, and `Workspace` must apply to both desktop `.sidebar` and `.mobile-menu`, preserving `Shift+Tab` focus trap, `Escape` dismissal, and shallow-viewport scroll (`667×300`).

---

## Task 1: Load Editorial Serif Font & Prune Public Navigation

**Files:**
- Modify: `app/layout.tsx:1-11`
- Modify: `components/public/public-nav.tsx:9-72`
- Test: `tests/e2e/public-visual.spec.ts:51-63`

**Interfaces:**
- Produces: CSS custom property `--font-editorial-serif` on `<html>`, pruned 3-link `Links` (`Works`, `About`, `Contact`), `.side-brand` displaying `Love Exposure`, and `.sidebar-meta` footnote (with `.sidebar-back` link to `worksHref` when `path.startsWith('/works/')`).

- [ ] **Step 1: Update the navigation test in `tests/e2e/public-visual.spec.ts` to assert pruned links (TDD)**

In `tests/e2e/public-visual.spec.ts`, update `'desktop navigation and category detail use approved destinations'` so it asserts:
- Desktop `nav` has links `Works` (`/#works`), `About` (`/about`), and `Contact` (`https://ashantilovexposure.myportfolio.com/contact`).
- `['Process', 'Gear', 'Workspace']` each have `toHaveCount(0)` in `nav`.
- Navigating to `/works/films` renders a `.sidebar-back` link pointing to `/#works` (or `/` when works hidden) inside `.sidebar`.

- [ ] **Step 2: Run the targeted test to verify it fails against current markup**

Run: `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "desktop navigation"`
Expected: FAIL because `Process`, `Gear`, and `Workspace` are still rendered and `.sidebar-back` does not exist yet.

- [ ] **Step 3: Load `Newsreader` in `app/layout.tsx`**

Import `Newsreader` from `"next/font/google"` alongside `Geist` with:
`{ subsets: ['latin'], style: ['normal', 'italic'], weight: ['400', '500', '600'], variable: '--font-editorial-serif' }`
and attach `newsreader.variable` to `<html className={cn("font-sans", geist.variable, newsreader.variable)}>`.

- [ ] **Step 4: Prune navigation and refine sidebar markup in `components/public/public-nav.tsx`**

In `components/public/public-nav.tsx`:
- Remove the three `<span>... <small>Coming soon</small></span>` lines (`Process`, `Gear`, `Workspace`) from `Links`, leaving only `Works`, `About`, and `Contact`.
- Change `.side-brand` text from `LOVE<br />EXPOSURE` to `Love Exposure`.
- Replace `<p>Film &amp; visual work<br />by Ashanti</p>` with a `<div className="sidebar-meta">` containing:
  - Conditional `<Link href={worksHref} className="sidebar-back">` with a crisp `12×12` inline `<svg aria-hidden="true">` left arrow + `All Works` when `path.startsWith('/works/')`.
  - `<p><em>Film &amp; visual work</em><span>by Ashanti</span></p>`.

- [ ] **Step 5: Run the targeted Playwright test to verify Task 1 passes**

Run: `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "desktop navigation|mobile menu|shallow mobile"`
Expected: PASS.

---

## Task 2: Style Borderless Floating Rail, Unclip Backdrops, & Update `DESIGN.md`

**Files:**
- Modify: `app/globals.css:40-145`, `app/globals.css:286-360`, `app/globals.css:394-430`, `app/globals.css:577-582`
- Modify: `DESIGN.md:10-25`, `DESIGN.md:36-75`
- Test: `tests/e2e/public-visual.spec.ts`

**Interfaces:**
- Consumes: `--font-editorial-serif`, `.sidebar`, `.side-brand`, `.sidebar-meta`, `.sidebar-back`, `.home-backdrop`, `.category-background` from Task 1 and existing routes.
- Produces: Borderless `200px` floating editorial rail, full-bleed `0 → 100vw` backdrop layout, and conditional `:has(...)` soft left-edge scrim.

- [ ] **Step 1: Add layout and floating-rail assertions in `tests/e2e/public-visual.spec.ts`**

Add a focused Playwright test `'editorial floating sidebar stays borderless over full-bleed backdrops'` that verifies at `1200×900`:
- On `/`:
  - `.sidebar` has `border-right-width: 0px`, `width: 200px`, and computed `font-family` including `Newsreader` (or `Georgia`).
  - `.sidebar::before` has computed `opacity: 1` and `pointer-events: none` when `.home-backdrop` is present.
  - `.home-backdrop` bounding box starts at `x <= 0` and spans `width >= 1200`.
  - Hovering `.sidebar nav a` keeps the link visible (`opacity !== '0'`).
- On `/about`:
  - `.sidebar` remains borderless (`border-right-width: 0px`) and `.sidebar::before` has computed `opacity: 0` (no dark vignette over flat red).
- On `/works/music-videos` (or when `.category-background` is present):
  - `.category-background` bounding box starts at `x === 0` and `width >= 1200`.
  - `.sidebar::before` has computed `opacity: 1`.
- At `390×844` mobile menu:
  - Opening Menu shows only `Works`, `About`, `Contact` (no `Process`, `Gear`, `Workspace`).

- [ ] **Step 2: Run the new Playwright test to verify it fails before CSS edits**

Run: `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "editorial floating sidebar"`
Expected: FAIL (`border-right-width` is `1px`, `width` is `224px`, `.home-backdrop` starts at `x = 224`).

- [ ] **Step 3: Implement the floating editorial rail, full-bleed unclipping, and adaptive scrim in `app/globals.css`**

Apply these exact CSS changes in `app/globals.css`:
- **`.sidebar`:**
  - `width: 200px; padding: 36px 24px 28px 30px; border-right: 0; background: transparent;`
  - `font-family: var(--font-editorial-serif), Georgia, "Times New Roman", serif;`
  - `--splat-label-fill: linear-gradient(#ffffff, #ffffff);` (so hover blood-splatter keeps crisp white serif lettering instead of paper texture).
  - Remove the old `.sidebar :is(.side-brand, nav a, nav span, p)` `background-clip: text; color: transparent;` rule.
- **`.sidebar::before` (adaptive edge scrim):**
  - Remove `.sidebar::before` from the `paper-texture.jpg` selector (keep `.public-content::before` and `.mobile-menu::before` textured).
  - Set `.sidebar::before` to `content: ""; position: absolute; inset: 0 auto 0 0; width: 280px; pointer-events: none; z-index: 0; opacity: 0; transition: opacity 200ms ease;`
  - `.public-shell:has(.home-backdrop) .sidebar::before { opacity: 1; background: linear-gradient(to right, rgb(22 4 6 / 48%) 0%, rgb(22 4 6 / 18%) 58%, transparent 100%); }`
  - `.public-shell:has(.category-background) .sidebar::before { opacity: 1; background: linear-gradient(to right, rgb(6 8 12 / 64%) 0%, rgb(6 8 12 / 30%) 58%, transparent 100%); }`
  - Under `@media (prefers-reduced-motion: reduce)`, disable the transition on `.sidebar::before` and `.sidebar nav a`.
- **Sidebar typography & hierarchy:**
  - `.side-brand`: `font-size: 16px; font-weight: 400; letter-spacing: 0.01em; line-height: 1.2; color: rgb(255 255 255 / 86%); transition: color 160ms ease;` (hover `#ffffff`).
  - `.sidebar nav`: `margin: auto 0; padding-bottom: 24px; gap: 12px; font-size: 15px; font-weight: 400; letter-spacing: 0.01em;`
  - `.sidebar nav a`: `color: rgb(255 255 255 / 56%); transition: color 160ms ease;` (hover/focus `#ffffff`).
  - `.sidebar nav a[aria-current="page"]`: `color: #ffffff; font-weight: 600; font-style: italic; text-decoration: none;` (override the old line-through only inside `.sidebar nav` while leaving hero/card line-through untouched).
  - `.sidebar-meta`: `display: flex; flex-direction: column; gap: 10px; font-size: 11px; line-height: 1.45; color: rgb(255 255 255 / 54%);`
  - `.sidebar-meta p`: `margin: 0;` with `.sidebar-meta em { display: block; font-style: italic; color: rgb(255 255 255 / 84%); }` and `.sidebar-meta span { display: block; }`.
  - `.sidebar-back`: `display: inline-flex; align-items: center; gap: 6px; width: fit-content; font-size: 12px; color: rgb(255 255 255 / 78%); transition: color 160ms ease;` (hover `#ffffff`).
  - Subtle contrast text-shadow when artwork sits behind text:
    - `.public-shell:has(.home-backdrop, .category-background) .sidebar :is(.side-brand, nav a, .sidebar-meta) { text-shadow: 0 1px 6px rgb(0 0 0 / 55%); }`
    - `.public-content:has(.category-background) :is(.category-projects-title, .category-projects-description, .project-title, .project-copy) { text-shadow: 0 1px 4px rgb(0 0 0 / 60%); }`
- **Full-bleed unclipping & footer alignment:**
  - `.public-content`: replace `margin-left: 224px` with `padding-left: 200px` (on desktop `> 932px`; reset `padding-left: 0` at `@media (max-width: 932px)`).
  - `.public-content > .home-view > .home-backdrop`: on desktop (`> 932px`), set `left: -200px; width: calc(100% + 200px);` (reset `left: 0; width: 100%;` at `@media (max-width: 932px)`).
  - `.public-shell footer`: set `left: 200px; right: 0;` on desktop (`left: 0;` at `@media (max-width: 932px)`).
- **Mobile menu typography continuity (`<= 932px`):**
  - Set `.mobile-menu nav { font-family: var(--font-editorial-serif), Georgia, "Times New Roman", serif; }` and style active link italic white (`aria-current="page"`).

- [ ] **Step 4: Update `DESIGN.md` to reflect the approved editorial floating rail**

Update the Typography, Layout, and Masthead and navigation sections in `DESIGN.md`:
- `desktop-nav`: `Newsreader` editorial serif (`15px`, regular `400`, italic `600` active), `200px` borderless floating rail above `932px`.
- Navigation order: `Works`, `About`, `Contact` (desktop and mobile).
- Full-bleed homepage and category backdrops spanning behind the floating rail with adaptive left-edge scrim.

- [ ] **Step 5: Run focused Playwright visual & cursor tests to verify Task 2 passes**

Run: `pnpm exec playwright test tests/e2e/public-visual.spec.ts tests/e2e/heart-cursor.spec.ts`
Expected: PASS.

---

## Task 3: Full Verification, Visual Inspection, & Acceptance Guide

**Files:**
- Create: `docs/qa/editorial-floating-sidebar-acceptance.md`

- [ ] **Step 1: Run TypeScript typecheck and ESLint**

Run: `pnpm exec tsc --noEmit; pnpm lint`
Expected: 0 errors.

- [ ] **Step 2: Run full affected public Playwright suite**

Run: `pnpm exec playwright test tests/e2e/public-visual.spec.ts tests/e2e/heart-cursor.spec.ts tests/e2e/public-read.spec.ts tests/e2e/public-projects.spec.ts tests/e2e/about.spec.ts tests/e2e/category-background.spec.ts`
Expected: All non-skipped tests PASS (report any skipped tests requiring local Supabase clearly).

- [ ] **Step 3: Visually inspect live rendered pages at desktop and mobile viewports**

Capture and inspect screenshots (via Playwright / `impeccable shot` or local dev server) of:
- `/` at `1440×900` (full-bleed goldfish behind editorial serif rail)
- `/works/music-videos` (or a GIF-backed category) at `1440×900` (full-bleed GIF behind floating rail + soft edge scrim + `← All Works`)
- `/about` at `1440×900` (borderless serif rail on clean brand red, no dark edge box)
- `/` at `390×844` with mobile menu open (3 serif links only)
Fix any visual, spacing, or contrast defect discovered before finishing.

- [ ] **Step 4: Run `acceptance-verify` and write the short QA guide**

Write `docs/qa/editorial-floating-sidebar-acceptance.md` mapping every approved requirement to steps, expected results, automated/visual evidence, and any remaining manual checks.
