# Portfolio-Wide Paper, Fountain Ink, Lace Trim & Creative Loading Design

## Intent

Extend the tactile paper, fountain-pen ink, and stitched floral lace visual system established on `/contact` across the entire public Love Exposure portfolio — **Global Paper Canvas & Sidebar**, **Works Gallery (`/`)**, **About (`/about`)**, and **Category & Project Detail pages (`/works/[slug]`, `/works/[slug]/projects/[projectId]`)** — while replacing generic pulsing public loading skeletons with a cohesive **Ink & Lace Slip** route loader and introducing a once-per-session **First-Time Entry Gate** starring an adapted, optimized version of Uiverse.io's **Notebook Button [Rustic]**.

## Goals, non-goals, and anti-goals

- **Goals:**
  - Deliver crisp, consistent crumpled `#BE1C24` red paper texture across all public routes (including long scrollable pages) with a global **over-ink crumpled crease pass** that makes bone-cream ink feel written *into* the red paper while automatically stepping aside behind full-bleed category GIF backdrops.
  - Adapt **About (`/about`)** with **Option A — Heirloom Portrait Print + Ink-on-Red Bio**: matte archival portrait print over a peeking kraft backing slip and stitched outer-edge floral lace (`lace-ribbon.webp`), ink-on-red handwritten heading & `Newsreader` bio, the exact matching torn cream email slip with lace peek + `copy` ink button, and inked social links.
  - Adapt **Works (`/`)** with **Option B — Layered Kraft-Backed Prints**: keep the full-bleed Goldfish backdrop & cutout portrait masthead untouched, upgrade the `Works` heading to fountain-pen ink, frame every category cover as a slender archival cream print resting over a peeking kraft backing slip (straightening cleanly on hover while the animated rollover plays), and pair it with `La Belle Aurore` captions featuring a hand-drawn ink strike-through on hover.
  - Adapt **Category & Project Detail pages (`/works/[slug]`)**: handwritten category & project titles, hand-circled ink jump/category links replacing rounded SaaS pills, hand-dashed project dividers, matte framed YouTube embeds & detail covers, hand-looped ink `Watch on YouTube` / `View Projects` links, and handwritten prev/next pagination.
  - Replace `PublicPageSkeleton` pulsing bars on public routes with the **Ink & Lace Slip** loader (torn cream paper slip over kraft corner + lace peek with animated looping crimson fountain-pen nib stroke).
  - Add a once-per-session **First-Time Entry Gate** on `/` adapting Uiverse.io's **Notebook Button [Rustic]** (`https://uiverse.io/AatreyuShau/brown-baboon-8`, preserving credit), re-paletted to Love Exposure's cream cotton folio, kraft backing, stitched floral lace, and crimson watercolor highlighter scribble, and performance-optimized (`numOctaves: 8 -> 2`, stepped stop-motion boil, `prefers-reduced-motion`).
- **Non-goals:**
  - Redesigning the Admin CMS, Admin login, or `AdminPageSkeleton` (admin stays in clean Operate mode).
  - Changing Supabase schemas, CMS fields, email delivery, or media upload pipelines.
  - Re-adding removed sidebar brand/footnote copy (keep the existing clean 3-link sidebar: `Works`, `About`, `Contact` + `All Works` back link inside `/works/...`).
- **Anti-goals:**
  - Placing floral lace on every single Works card (keep lace precious to the Contact brief, About portrait/email slip, Entry Gate folio, and Ink & Lace Loader so the Works gallery stays footage-led).
  - Blocking SSR/SEO content or trapping returning visitors behind the Entry Gate on every route change or page reload in the same session.
  - Shipping unoptimized `numOctaves="8"` continuous SVG filter animations that cause frame drops on laptops or phones.

## Constraints

- **Existing stack & conventions:** Next.js 16 App Router, React 19, TypeScript, CSS Modules + `app/globals.css`, existing `next/font/google` variables (`--font-hand-title` = `Homemade Apple`, `--font-hand-note` = `La Belle Aurore`, `--font-editorial-serif` = `Newsreader`), GSAP (`@gsap/react`), and existing `/portfolio-assets/paper-texture.jpg` & `/portfolio-assets/lace-ribbon.webp`.
- **Accessibility & responsiveness:** WCAG AA+ contrast across red paper (`#FBF3E6` on `#BE1C24`) and cream paper (`#1A243A` / `#454D60` / `#8F121A` on `#F5EFE3`), keyboard focus outlines (`#FFFFFF` on crimson, `#8F121A` on cream), `Escape`/`Enter`/`Space` dismissal on the Entry Gate, `prefers-reduced-motion: reduce` support across all transitions/boils/strokes, and zero horizontal overflow at `1200px`, `768px`, and `390px`.
- **Attribution requirement:** Include the Uiverse.io source credit comment at the top of the adapted Notebook Button component and stylesheet.

## Approaches considered

- **About:**
  - **Option A — Heirloom Portrait Print + Ink-on-Red Bio *(Chosen)*:** Keeps the large cream cotton sheet special to Contact's interactive form while echoing Contact's exact kraft-backing + outer-edge lace silhouette on the portrait and reusing the torn cream email slip.
  - **Option B — Portrait Print + Cream Bio Sheet:** Heavier dual-sheet contrast on `/about`.
- **Works:**
  - **Option A — Matte Darkroom Prints:** Single cream print margin per cover.
  - **Option B — Layered Kraft-Backed Prints *(Chosen)*:** Adds a subtle peeking kraft backing slip behind each archival cream print, unifying Works' layered paper depth directly with Contact and About while keeping lace off the 6-card grid so footage stays primary.
- **Route Loader:**
  - **Concept 1 — Ink & Lace Slip *(Chosen)*:** Compact torn cream slip over kraft corner + lace peek drawing a looping crimson nib stroke — matches Contact & Entry Gate seamlessly.
  - **Concept 2 — Darkroom Developing Print / Concept 3 — Borderless Ink Folio:** Alternative cinema/minimal loaders.

## Design

### 1. Global Paper Canvas, Over-Ink Crease Pass & Sidebar (`app/globals.css`)

- **Crisp global paper texture:** Set `.public-shell::before` to `position: fixed; inset: 0;` with `background: url('/portfolio-assets/paper-texture.jpg') center / cover no-repeat; mix-blend-mode: soft-light; opacity: 0.55; z-index: 0;` so long scrollable pages (`/` Works and multi-project `/works/[slug]`) retain razor-sharp crumpled paper grain instead of vertically stretching the image.
- **Global over-ink crumpled crease pass:** Move Contact's over-ink crease overlay up to `.public-shell::after` (`position: fixed; inset: 0; pointer-events: none; z-index: 6; background: url('/portfolio-assets/paper-texture.jpg') center / cover no-repeat; mix-blend-mode: soft-light; opacity: 0.30;`) and remove the duplicate `.creaseOverlay` from `components/public/contact.module.css`. Automatically hide `.public-shell:has(.category-background)::after` so full-bleed GIF category backdrops and video embeds stay crisp and unmuddied.
- **Layering contract:**
  - `0`: Global crumpled paper base (`.public-shell::before`) and category backdrops.
  - `1–5`: Red-paper ink text (headings, bios, FAQs, captions, project text) — receives the over-ink crease pass!
  - `6`: Global over-ink crease pass (`.public-shell::after`).
  - `8–12`: Raised physical artifacts (Contact layered brief & email slip, About portrait print & email slip, Works layered prints, framed YouTube embeds, floating `.sidebar` at `z-index: 15`, `.mobile-header` at `z-index: 15`, `.mobile-menu` at `z-index: 25`).
  - `40`: First-Time Entry Gate curtain (`.entryGate`), with `HeartCursor` elevated above it (`z-index: 50`) so the custom cursor stays visible when hovering `PRESS ME`!
- **Floating Editorial Sidebar & Footer:** Keep the clean 3-link sidebar structure (`Works`, `About`, `Contact` + `All Works` back anchor on `/works/...`) and existing left-edge scrim behavior over backdrops. Upgrade the active `aria-current="page"` link in `.sidebar` and `.mobile-menu` to `La Belle Aurore` (`21px` desktop / `30px` mobile) with a hand-drawn bone-cream SVG underline (`::after`), while keeping inactive links in quiet `Newsreader` (or `Helvetica` if overridden — wait: update `DESIGN.md` & `public-visual.spec.ts` consistently with `Newsreader` editorial serif + `La Belle Aurore` active ink!). Set the closing footer (`Thank you for visiting.`) in bone-cream `La Belle Aurore` (`16px`).

### 2. First-Time Entry Gate (`components/public/entry-gate.tsx` & `entry-gate.module.css`)

- **Placement & Trigger:** Rendered inside `HomeView` (only when `!embedded`, so Admin homepage previews never show the gate). On mount, checks `window.sessionStorage.getItem("love-exposure:entered") === "1"`. If not yet entered, renders the opening curtain (`role="dialog"`, `aria-modal="true"`, `aria-label="Enter Love Exposure"`), locking body scroll cleanly while open and restoring focus/scroll on dismiss.
- **Visual composition:**
  - Full-viewport crumpled `#BE1C24` red paper curtain (`position: fixed; inset: 0; z-index: 40;`) with paper texture & deep vignette.
  - Centered tactile archival folio stack: peeking kraft backing (`#D8C6A8`, `+2.1deg`), stitched right-edge `lace-ribbon.webp`, and deckled cream cotton sheet (`#F5EFE3`, `-0.8deg`, grayscale-neutralized paper grain + faint inner stitch seam).
  - Folio copy: `Love Exposure` in `Homemade Apple` dried crimson ink (`#8F121A`), italic `Newsreader` subtitle (`Film & visual work — by Ashanti`), the adapted **Notebook Button [Rustic]** (`PRESS ME`), and quiet `La Belle Aurore` footer whisper (`open the portfolio`).
- **Adapted & Optimized Uiverse `Notebook Button [Rustic]`:**
  - Preserves credit comment at top of component & CSS Module:
    `/* Adapted from Uiverse.io — Notebook Button [Rustic] by AatreyuShau (https://uiverse.io/AatreyuShau/brown-baboon-8) */`
  - Keeps every hallmark behavior:
    - Hand-drawn curly pointer arrow SVG (`.rusticArrow`) positioned left of the button, tilting `-15deg` on hover and swinging `-135deg` on active press.
    - Sweeping hand-scribbled highlighter SVG path (`.rusticHighlight`) drawing across the button (`stroke-dashoffset: 1000 -> 0`) on hover in warm crimson watercolor ink (`rgba(190, 28, 36, 0.34)`), shifting to deep blue-black ink (`rgba(26, 36, 58, 0.34)`) on active press.
    - Organic hand-drawn line boil and pressed inset shadow (`box-shadow: inset rgba(26, 36, 58, 0.72) 4px 4px 0 1px`).
  - **Optimizations:**
    - Reduce SVG `<feTurbulence>` `numOctaves` from `8` → `2` with `useId()`-scoped filter IDs.
    - Animate filter swaps using `steps(2, end)` stop-motion keyframes (`1.1s` idle, `0.9s` hover, `0.45s` active) rather than continuous smooth filter interpolation.
    - Disable boil animation and paper-peel duration under `prefers-reduced-motion: reduce`.
- **Dismissal & Transition:** Clicking `PRESS ME` (or pressing `Escape`) writes `"1"` to `sessionStorage`, plays a smooth paper-curtain upward peel (`translateY(-102%) rotate(-1.5deg)` + opacity fade over `620ms`, instant under reduced motion), and unmounts the dialog cleanly.

### 3. Creative Route Loader — Ink & Lace Slip (`components/public/ink-lace-loader.tsx` & `ink-lace-loader.module.css`)

- Replaces `PublicPageSkeleton`'s pulsing SaaS bars across `app/(public)/about/loading.tsx`, `app/(public)/contact/loading.tsx`, and `app/(public)/works/[slug]/loading.tsx` (while leaving `AdminPageSkeleton` in `components/page-skeleton.tsx` untouched!).
- Visual anatomy (`<main className={styles.stage} role="status" aria-busy="true" aria-label={label}>`):
  - Centered compact layered paper stack (`z-index: 8`, above the global crease pass): peeking kraft corner (`#D8C6A8`, `+2.6deg`), stitched right-edge `lace-ribbon.webp`, and torn cream cotton slip (`#F5EFE3`, `-1.2deg`, grayscale-neutralized paper grain).
  - Inside the slip (`mix-blend-mode: multiply`): a looping crimson SVG fountain-pen calligraphy flourish drawing itself continuously (`stroke-dashoffset` over `2.1s`, static under `prefers-reduced-motion: reduce`) above a handwritten `La Belle Aurore` route caption (`"opening about…"`, `"opening contact…"`, `"turning the page…"`).

### 4. About Page — Option A: Heirloom Portrait Print + Ink-on-Red Bio (`components/public/about-profile.tsx`, `about-email-slip.tsx`, `about.module.css`)

- **Heading:** `<h1>About</h1>` in `Homemade Apple` bone-cream ink (`clamp(34px, 5cqi, 46px)`) + hand-drawn SVG underline centered above the two-column profile grid.
- **Left column — Heirloom Portrait Print (when `portrait` exists):**
  - `.portraitStack` (`z-index: 8`, padded slightly on right so lace/kraft stay inside viewport on `390px` mobile):
    - Peeking kraft backing slip (`#D8C6A8`, `+2.3deg`, torn deckled `clip-path`, grayscale-neutralized paper texture).
    - Stitched outer-edge floral lace (`lace-ribbon.webp`, `repeat-y`, silhouetted against the crimson canvas along the right edge).
    - Matte archival cream print frame (`#F5EFE3`, `8px 8px 14px` print margin, `-1.3deg` tilt straightening gently on hover) wrapping the square CMS portrait `<img>` cleanly with zero distortion or cropping loss, plus a quiet handwritten caption line if `profile.name` is present (or clean bottom archival margin).
- **Right column — Ink-on-Red Bio & Shared Email Slip:**
  - `<h2>` (`profile.name`) in `Homemade Apple` bone-cream ink (`clamp(26px, 4cqi, 34px)`), `profile.roles` in `Newsreader` italic, `profile.education` in `La Belle Aurore`, and `profile.bio` in readable ink-absorbed `Newsreader` (`15.5px`, `line-height: 1.62`).
  - **Shared Torn Email Slip (`AboutEmailSlip` client component):** Exact visual sibling of `/contact`'s torn cream email slip (`#F4ECE0`, `La Belle Aurore` blue-black ink `#1A243A`) with delicate right-edge `lace-ribbon.webp` peek + handwritten `copy` / `copied ✓` ink button (`aria-live="polite"`).
  - **Social links (`ul[aria-label="Social links"]`):** Preserves semantic list and `target="_blank" rel="noopener noreferrer"`, styled in `La Belle Aurore` (`24px`) bone-cream ink with hand-dashed bottom rules and handwritten `/` separators (preserving blood-splatter hover cleanly).

### 5. Works Gallery — Option B: Layered Kraft-Backed Prints (`components/public/works-gallery.tsx` & `app/globals.css`)

- **Hero:** Keeps the iconic full-bleed Goldfish animated backdrop, cutout `Logo.png`, and `30px` line-through `Love Exposure` `<h1>` untouched.
- **Works heading:** `.works h2` styled in `Homemade Apple` bone-cream ink + hand-drawn SVG underline.
- **Layered Kraft-Backed Prints:**
  - Each `.work-card` wraps `.cover` in `.work-print-stack` (`z-index: 8`, with `padding: 4px 6px 8px` so the tilted backing stays inside grid tracks with zero horizontal overflow):
    - `.work-backing` (`aria-hidden="true"`): peeking kraft backing slip (`#D8C6A8`, `+1.8deg`, torn `clip-path`, grayscale-neutralized paper grain, soft contact shadow).
    - `.work-frame`: slender archival cream matte print frame (`#F5EFE3`, `6px 6px 8px` padding, subtle alternating organic tilt `-0.9deg` / `+0.65deg` / `-0.45deg` straightening to `0deg` + `-3px` lift on hover; `0deg` under reduced motion).
    - Inner `.cover`: crisp rectangular photo print crop (`aspect-ratio: 1.28`, `border-radius: 2px`) housing the still image and on-hover animated `.rollover` preview with subtle warm wash.
  - **Caption:** `.work-card > span` in `La Belle Aurore` bone-cream ink (`clamp(21px, 2.2vw, 27px)`), using an animated hand-drawn bone-cream SVG ink strike-through (`::after`) on hover (and maintaining clear `text-decoration` fallback for reduced motion).

### 6. Category & Project Detail Pages (`app/(public)/works/[slug]/page.tsx`, `components/public/project-details.tsx`, `app/globals.css`)

- **Titles & copy:** `.category-projects-title`, `.detail h1`, and `.project-title` in `Homemade Apple` bone-cream ink (centered category headings underscored by a hand-drawn SVG ink stroke); `.category-projects-description`, `.project-copy p`, and `.detail p` in readable `Newsreader`; `.project-year`, `.project-kicker`, and `.project-copy div > :is(h2, h3)` (`Contribution / Role`, `Credits`) in `La Belle Aurore`.
- **Hand-circled jump & category links (zero SaaS pills):** Replace rounded `.category-pill` buttons with transparent `La Belle Aurore` ink links wrapped with an organic SVG hand-drawn bone-cream loop (`stroke-dashoffset` animating in on hover/focus and pinned open when `aria-current="page"`).
- **Hand-dashed project dividers:** `.category-projects > article + article` uses `border-top: 1px dashed rgba(251, 243, 230, 0.42)` (tactile ink-dashed look while preserving `border-top-width: 1px`).
- **Matte archival media frames:** Wrap `.youtube-player` and `.detail-cover` in a crisp slender archival cream print frame (`#F5EFE3`, `7px` margin, subtle shadow, `z-index: 8`) keeping 16:9 / 1.28 aspect ratios and user-initiated playback untouched.
- **Hand-looped action links & pagination:** Style `.project-link` (`Watch on YouTube` / `View Projects`) as a hand-looped bone-cream `La Belle Aurore` ink button (matching Contact's `Send note` organic loop silhouette), and `.project-back` + `.category-pager-link` (`← Previous` / `Next →`) in `La Belle Aurore` ink with dashed underlines.

## Builder calls

- **Entry Gate scope (proposal):** Mount `EntryGate` on `/` (`HomeView` when `!embedded`) so first-time visitors entering the portfolio get the full opening moment while direct deep-links (e.g. a client clicking `/contact` from an email or `/about` from Instagram) open immediately without extra clicks.
- **Shared email slip component (proposal):** Extract a small reusable `TornEmailSlip` client component (or `AboutEmailSlip`) so About and Contact share the exact same torn paper + lace peek + `copy` ink interaction without code drift.
- **Test helper for Entry Gate (proposal):** Add dedicated Playwright tests verifying Entry Gate first-visit display, `PRESS ME` dismissal + `sessionStorage` persistence across reloads, and `Escape` dismissal; for existing homepage-only tests in `tests/e2e/public-visual.spec.ts` and `tests/e2e/contact.spec.ts`, seed `sessionStorage.setItem("love-exposure:entered", "1")` via `addInitScript` so they verify post-entry navigation/gallery behavior cleanly without flaking on the first-visit gate.

## Acceptance criteria

- All public routes render sharp, non-stretched `#BE1C24` crumpled paper texture with the global over-ink crease pass (automatically hidden behind full-bleed `.category-background` GIFs).
- First-time visit to `/` displays the full-viewport **First-Time Entry Gate** with the adapted, performance-optimized Uiverse `Notebook Button [Rustic]` (`PRESS ME`, credit preserved, `numOctaves="2"`, stepped boil, crimson watercolor highlight scribble, rotating curly arrow). Clicking `PRESS ME` or pressing `Escape` peels the curtain open, stores `love-exposure:entered=1` in `sessionStorage`, and skips the gate on subsequent navigations/reloads in the same session.
- Public route loading boundaries (`about`, `contact`, `works/[slug]`) render the **Ink & Lace Slip** loader instead of pulsing skeleton bars, while `AdminPageSkeleton` remains unchanged.
- `/about` renders the **Heirloom Portrait Print** (matte cream border + peeking kraft backing + stitched outer-edge `lace-ribbon.webp`), ink-on-red handwritten heading & `Newsreader` bio, torn cream email slip with lace peek + working `copy` button, and inked social links with zero horizontal overflow at `1200px` and `390px`.
- `/` Works gallery preserves the Goldfish masthead hero and renders **Layered Kraft-Backed Prints** (straightening smoothly on hover with animated rollover intact) and `La Belle Aurore` captions with hand-drawn ink strike-through on hover.
- `/works/[slug]` and `/works/[slug]/projects/[projectId]` render handwritten headings, hand-circled ink jump/category links (zero rounded SaaS pills), hand-dashed project dividers, matte framed YouTube embeds, hand-looped `Watch on YouTube` / `View Projects` links, and handwritten prev/next pagination.
- `pnpm build`, ESLint, Playwright E2E suite (updated + new Entry Gate & Loader tests), and live desktop (`1200×900`) & mobile (`390×844`) screenshot inspections pass with zero console errors and zero horizontal overflow, and `DESIGN.md` is updated to document the unified portfolio system.
