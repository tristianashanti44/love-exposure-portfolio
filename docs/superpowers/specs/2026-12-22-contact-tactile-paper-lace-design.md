# Contact Page Redesign — Lean Layered Paper, Fountain Ink & Stitched Lace Trim

## Intent

Redesign `/contact` to eliminate the visual mismatch between Love Exposure's crumpled `#BE1C24` red paper canvas and the current SaaS-style modal card, rounded pill buttons, and flat white digital type. Transform `/contact` into a tactile, romantic-gothic cinema-zine desk spread where text feels physically written in pen and ink into the paper, and the inquiry form sits as a layered deckled cream stationery sheet over a peeking kraft backing slip, finished with sheer floral scalloped lace trim stitched along the outer edge.

Keep scope strictly to `/contact` (plus loading the two reusable handwriting fonts on `<html>` so Works and About can adopt the same paper-and-ink language in a later pass).

## Goals, non-goals, and anti-goals

- **Goals:**
  - Make light text on the crumpled `#BE1C24` red canvas feel absorbed *into* the paper creases rather than floating digitally on top.
  - Replace the smooth `#FAF6F1` rounded card with a **Lean Layered Brief**: a slightly angled, deckled-edge cream cotton stationery sheet (`#F5EFE3`) layered over a peeking kraft backing slip (`#D8C6A8`), trimmed along the right outer edge with **real transparent floral scalloped lace** processed from the user's supplied lace image.
  - Replace SaaS UI controls with tactile pen-and-paper equivalents: torn cream email slip with a subtle lace peek and handwritten `copy` link, hand-circled crimson ink service choices, transparent ruled fountain-pen inputs (`La Belle Aurore` in blue-black ink blended via `mix-blend-mode: multiply`), and a hand-looped crimson ink `Send note` button that transitions into an inked `sent ✓` stamp.
  - Strip out UI slop and redundant copy (no filmstrip prop, no `"(circle one)"` helper, no `"Optional"` badge, no redundant `"Tagged as ..."` footer line, concise 1-line lead & crisp FAQ answers).
  - Preserve 100% of existing `/contact` behavior: Supabase published email from `about_content`, EmailJS submission payload (`{ from_name, from_email, project_type, message }`), `react-hook-form` + Zod validation, optional single-select service tagging + contextual placeholders, honeypot + 30s cooldown, heart-cursor pause over text inputs, keyboard accessibility, WCAG AA+ contrast, and zero horizontal overflow on desktop and mobile.
- **Non-goals:**
  - Redesigning Works (`/`), category pages (`/works/[slug]`), `/about`, the floating editorial sidebar, mobile menu, or Admin CMS in this pass (deferred to a follow-up phase).
  - Adding database tables, Supabase migrations, file uploads, or new form fields.
- **Anti-goals:**
  - Leaving rounded SaaS pills, white bordered input boxes, or decorative filler props (like filmstrips) on `/contact`.
  - Chopping lace into stubby masking-tape rectangles instead of placing it like real fabric edge trim.
  - Sacrificing text readability, touch targets, keyboard focus visibility, or mobile viewport bounds for aesthetic tilt/overflow.

## Constraints

- **Existing stack & conventions:** Next.js 16 App Router (`app/(public)/contact/page.tsx` remains a Server Component), CSS Modules (`components/public/contact.module.css`), `next/font/google`, `sharp` (already in `package.json`) for one-time transparent lace asset generation into `public/portfolio-assets/`, `@emailjs/browser`, `react-hook-form`, `zod`, and Playwright E2E tests (`tests/e2e/contact.spec.ts`).
- **Accessibility & performance:**
  - Minimum WCAG AA contrast across both red-paper ink (`#FBF3E6` on `#BE1C24`) and cream-sheet fountain ink (`#1A243A` / `#454D60` / `#8F121A` on `#F5EFE3`).
  - Inputs remain at `>= 16px` computed font size (preventing iOS Safari auto-zoom) and `>= 44px` comfortable touch targets on interactive controls.
  - Static inline SVG filters scoped only to display headings/ink accents (never heavy dynamic animations); full `prefers-reduced-motion: reduce` support.
  - Zero horizontal scroll overflow at `1200px`, `768px`, and `390px` viewports.

## Approaches considered

1. **Option A — Layered Brief on Red Paper + Stitched Outer-Edge Lace Trim *(Chosen)*:** Keeps Love Exposure's signature `#BE1C24` crumpled red paper canvas, absorbs light fountain-pen ink into the red creases, replaces tape with sheer floral scalloped lace stitched along the right outer edge of the deckled cream brief (peeking over the kraft backing slip, with a matching delicate lace peek beside the torn email slip), and strips out all excess props and copy.
   - *Trade-off:* Light ink over crumpled red requires careful opacity and crease layering to maintain WCAG AA contrast while feeling physically embedded.
2. **Option B — Cream Scrapbook Desk (`webdesign.kernjosh.com`-style):** Flips `/contact` to a warm cream paper canvas with dark ink, pinned scrap FAQs, and scattered desk props.
   - *Trade-off:* Breaks red-canvas continuity with Works and About and requires re-theming the floating sidebar on `/contact`.
3. **Option C — Folded Letter & Paper Pocket / Top Wrapping Band / Corner Tuck:** Alternative paper-pocket and lace-band layouts.
   - *Trade-off:* More formal/rigid than the loose cinema-zine aesthetic, or places lace closer to the form header copy rather than framing the outer edge cleanly against the crimson canvas.

## Design

### 1. Typography & Ink Materiality (`app/layout.tsx` + `contact.module.css`)

- Load two authentic fine-nib handwriting fonts in `app/layout.tsx` via `next/font/google` alongside existing `Geist` and `Newsreader`:
  - `Homemade_Apple` (`weight: "400"`, `variable: "--font-hand-title"`) — expressive fountain-pen headings (`Contact`, `Project inquiry`, `Send note`, `sent ✓`).
  - `La_Belle_Aurore` (`weight: "400"`, `variable: "--font-hand-note"`) — candid fine-nib pen notes, email slip text, FAQ questions, service choices, form labels, and typed user input.
  - `Newsreader` (`--font-editorial-serif`) — ink-absorbed italic lead copy, FAQ answers, and calm italic input placeholders.
- **Ink-in-fiber physics:**
  - **Red paper ink (left column):** Bone-cream gel-pen pigment (`rgba(251, 243, 230, 0.92)`), subtle SVG micro-displacement (`feTurbulence` + `feDisplacementMap` with `scale="1.1"` on display headings) plus a **top-layer crumpled paper crease overlay** (`pointer-events: none`, `/portfolio-assets/paper-texture.jpg`, `mix-blend-mode: soft-light`) layered *above* the left-column red-paper text and *below* the raised paper elements (email slip and right-hand paper stack) so the crumpled paper's ridges break across the handwriting naturally.
  - **Cream paper ink (right sheet & email slip):** Blue-black fountain ink (`#1A243A`), muted slate-ink labels (`#454D60`), and dried crimson markup ink (`#8F121A`) blended into the cream cotton sheet via `mix-blend-mode: multiply`, sandwiched between an under-layer and subtle top-layer paper fiber texture (`paper-texture.jpg` at low opacity) so overlapping strokes and letters read as ink soaked into rag cotton paper.

### 2. Photographic Transparent Lace Asset (`public/portfolio-assets/lace-ribbon.webp`)

- Generate `public/portfolio-assets/lace-ribbon.webp` once from the user's supplied floral lace image (`uploaded_media_1797928633271.png`) using a small one-off `sharp` processing script:
  - Crop tightly around the vertical lace strip (preserving the full scalloped floral picot edge on the right and finished hem on the left, trimmed to a clean seamless vertical motif repeat).
  - Convert luminance to alpha so the pure black background becomes `alpha: 0`, the sheer tulle mesh stays delicate semi-transparent fabric, and the white/ivory embroidered rose petals and picots stay crisp warm ivory (`#FAF4EC`).
  - Target compact file size (`< 60 KB`) for instant load.
- Rendered purely as decorative CSS/background or `aria-hidden="true"` layers (`background-repeat: repeat-y`) with subtle `filter: drop-shadow(0 2px 4px rgba(48, 6, 10, 0.34))` so it scales seamlessly to any form height.

### 3. Left Column — Lean Ink Notes & Torn Email Slip

- **Heading:** `<h1>Contact</h1>` (`Homemade Apple`, slight `-1.8deg` tilt) + hand-drawn SVG bone-cream underline.
- **Lead copy:** `"Editing & production for music videos, films, and brands."` (`Newsreader` italic, concise 1–2 lines).
- **Direct email row** (rendered when published `email` is non-empty):
  - **Torn cream email slip (`#F4ECE0`):** Deckled `clip-path`, subtle `-1.3deg` tilt (straightens smoothly to `0deg` on hover), paper fiber texture, and soft paper shadow. Contains the `<a href="mailto:...">` in `La Belle Aurore` blue-black ink (`min-height: 44px`).
  - **Matching lace peek:** A small vertical strip of `lace-ribbon.webp` tucked neatly behind the right edge of the email slip (`aria-hidden="true"`), uniting the two paper pieces as one set.
  - **Handwritten `copy` action:** Borderless ink button (`copy` → `copied ✓` for 2s) with a hand-dashed bottom rule and `aria-live="polite"` status announcement.
- **Lean 3-item inked FAQ (`<details>` / `<summary>`):**
  - Updated concise copy in `lib/portfolio/contact.ts`:
    1. **What to include** *(defaultOpen: true)* — `"Project type, timeline, references, and rough budget."`
    2. **Reply time** — `"1–2 business days. Email directly above for urgent cuts."`
    3. **Next steps** — `"I'll check availability and reply with next steps or a quote."`
  - Separated by hand-drawn dashed SVG ink dividers; `La Belle Aurore` summary headings with rotating hand-drawn `+` mark; `Newsreader` answers.
- **Hand-drawn pointer note (`aria-hidden="true"`):** Subtle `"write here"` script + curved hand-drawn chalk arrow pointing right toward the layered stationery brief on desktop (and tucked subtly downward on stacked single-column mobile).

### 4. Right Column — Lean Layered Stationery Brief + Stitched Outer-Edge Lace Trim

- **Physical stack (strictly paper, ink, and lace — zero filmstrip or extra props):**
  1. **Kraft backing slip (`#D8C6A8`):** Positioned behind the main sheet, tilted `+1.9deg`, torn deckled `clip-path`, warm paper texture, soft ambient + contact shadow.
  2. **Stitched outer-edge floral lace trim (`lace-ribbon.webp`):** Positioned tucked along the right outer edge of the cream sheet (peeking cleanly past both the cream edge and kraft backing so the ivory floral scallops silhouette against the `#BE1C24` red canvas). Accompanied by a faint vertical dashed stitch seam (`1px dashed rgba(132, 92, 72, 0.3)`) just inside the right edge of the cream sheet.
  3. **Main deckled cream cotton sheet (`#F5EFE3`):** Tilted `-0.65deg`, deckled torn-edge `clip-path`, cotton paper fiber texture + soft inner aged-edge vignette.
- **Header:** `<h2>Project inquiry</h2>` (`Homemade Apple`, `#8F121A`) + quiet `1–2 days` (`La Belle Aurore`, `#454D60`), separated by a hand-drawn SVG ink rule.
- **Optional `"What are we making?"` hand-circled selector:**
  - Label row: `What are we making?` on the left; `clear` ink link on the right only when a service is selected (no `"Optional"` badge, no `"(circle one)"` text).
  - All 6 services (`Music Video`, `Film`, `Brand / Ad`, `Content Creator`, `Commission / Edit`, `Other`) rendered as transparent ink buttons (`type="button"`, `aria-pressed={pressed}`). Clicking draws an organic crimson SVG pen loop around the option (`stroke-dashoffset` animation, `300ms`). Clicking again or clicking `clear` removes the loop cleanly.
  - Selecting a service updates the `Message` placeholder to concise, tailored prompts (still defaulting to `"Project type, timeline, refs, rough budget."` when none is selected, and sending `"General inquiry"` on submit).
- **Ruled fountain-pen fields:**
  - Two-column `Name` + `Email` row (stacks below `480px` container width) and full-width `Message` textarea.
  - Labels: `Name`, `Email`, `Message` (`La Belle Aurore`).
  - Transparent inputs over hand-drawn SVG ink baselines (`Name`, `Email`) that shift from charcoal ink to crimson ink on `:focus-within`, and notebook-ruled lines (`repeating-linear-gradient`) on `Message`.
  - Typed text renders in `La Belle Aurore` (`22px`, `line-height: 29px` aligned to the ruled lines in textarea) in blue-black fountain ink (`#1A243A`) with `mix-blend-mode: multiply`.
  - Inline Zod validation errors in `#8F121A` crimson ink below invalid fields (`aria-invalid`, `aria-describedby`).
- **Footer & CTA:**
  - No `"Tagged as ..."` footer clutter (selection state is already visibly hand-circled and exposed via `aria-pressed="true"` on the active service button).
  - Right-aligned `Send note` button in `Homemade Apple` crimson ink framed by a hand-drawn SVG ink loop (`min-height: 46px`), updating cleanly to `Sending…` or `Wait Xs` during submission/cooldown.
- **Sent & Error states:**
  - **Sent:** Inline replacement inside the cotton sheet showing a tilted crimson-ink `sent ✓` stamped heading (`ref={sentHeadingRef}`, `tabIndex={-1}`), concise confirmation (*"Thanks, {name} — your {projectType} note is in my inbox. I'll reply in 1–2 days."*), and an underlined ink `write another note →` reset button.
  - **Error:** Hand-ruled crimson ink alert box (`role="alert"`) with direct `mailto:` fallback link.

### 5. Responsive, Accessibility & Verification Details

- **Responsive containment:** Add horizontal breathing room (`padding-inline`) on `.sheetStack` so the peeking kraft backing slip (`+1.9deg`) and right-edge floral lace trim never trigger horizontal scrollbars at `1200px`, `768px`, or `390px` (narrowing the lace overhang slightly at `<= 540px`).
- **Focus & cursor:** Preserve high-contrast `#FFFFFF` focus-visible outlines on the red canvas and `#8F121A` outlines inside the cream sheet; preserve `HeartCursor` pausing over `input`/`textarea`.
- **Reduced motion:** Disable pen-loop stroke animations, slip hover straightening, and `<details>` height transitions when `prefers-reduced-motion: reduce`.
- **Docs & tests:**
  - Update `DESIGN.md` Contact page section to document the Lean Layered Paper Brief, fountain-pen typography, and stitched outer-edge lace trim.
  - Update `tests/e2e/contact.spec.ts` assertions to match the lean copy (`What to include`, `Reply time`, `Send note`, `sent ✓`, `write another note`) while keeping full verification of routing, service circling/clearing/placeholders, validation, EmailJS payload + fallback error, heart-cursor pausing, and zero horizontal overflow on desktop & mobile.

## Builder calls

- **Lace asset format (proposal):** Save the processed transparent lace strip as `public/portfolio-assets/lace-ribbon.webp` (consistent with `hover-splatter.webp`), using a small one-off `sharp` script and removing the temporary script after generation.
- **Scoped SVG filter IDs (proposal):** Prefix inline `<filter>` IDs with React `useId()` inside `ContactView` so SVG ink displacement works reliably without global ID collisions.
- **Keep existing sidebar & global shell unchanged (proposal):** Leave `PublicShell`, `/`, `/works/...`, and `/about` untouched for now; only add the `--font-hand-title` and `--font-hand-note` CSS variables to `<html>` in `app/layout.tsx` so future phases can adopt them with zero rework.

## Acceptance criteria

- `/contact` renders on the `#BE1C24` crumpled red paper canvas with bone-cream fountain-pen headings/notes visually absorbed into the paper creases, a torn cream email slip with a delicate lace peek + working `copy` button, 3 concise inked FAQ disclosures, and a hand-drawn arrow pointing to the form sheet.
- The inquiry form renders as a deckled cream cotton sheet (`#F5EFE3`) tilted subtly over a peeking kraft backing slip (`#D8C6A8`) with transparent photographic floral scalloped lace (`lace-ribbon.webp`) stitched along the right outer edge — with zero filmstrip props, zero SaaS pills/boxes, and zero redundant footer tags.
- Service options (`Music Video`, `Film`, `Brand / Ad`, `Content Creator`, `Commission / Edit`, `Other`) toggle a hand-drawn crimson SVG loop with `aria-pressed`, update concise textarea placeholders, and reset via `clear`.
- `Name`, `Email`, and `Message` use transparent ruled pen lines with blue-black fountain-pen ink, preserve Zod validation, EmailJS `{ from_name, from_email, project_type, message }` delivery, inline `sent ✓` stamp confirmation + reset, error fallback, and heart-cursor pause over inputs.
- Playwright E2E suite (`tests/e2e/contact.spec.ts`) passes at desktop (`1200px`) and mobile (`390px`) with zero console errors and zero horizontal overflow, and `DESIGN.md` reflects the new `/contact` design.
