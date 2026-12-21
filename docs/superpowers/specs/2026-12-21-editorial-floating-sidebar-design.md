# Editorial floating sidebar design

## Intent

Replace the boxed, red paper-textured desktop sidebar with a minimal, borderless **editorial serif floating rail** across the public portfolio. When a category page displays an uploaded background GIF/media, or when the homepage displays the goldfish hero backdrop, the artwork now spans full-bleed across the entire viewport behind the floating typography instead of colliding with a `224px` red wall and hard vertical border. Remove unimplemented placeholder items (`Process`, `Gear`, `Workspace`) so navigation stays focused on live destinations (`Works`, `About`, `Contact`).

## Goals, non-goals, and anti-goals

- **Goals:**
  - Eliminate the hard visual seam and palette clash between the desktop sidebar and full-bleed category background GIFs.
  - Apply one cohesive, gallery-inspired minimal sidebar across the entire public portfolio (`/` Home, `/about`, `/works/[slug]`, and `/works/[slug]/projects/[projectId]`).
  - Use a small, refined editorial serif voice for the floating rail (inspired by minimal photography/film exhibition indexes) while keeping Love Exposure's bold Helvetica hero, italic Works labels, crimson canvas, and visceral hover character intact.
  - Prune `Process`, `Gear`, and `Workspace` from both desktop and mobile navigation so only live links (`Works`, `About`, `Contact`) remain.
  - Maintain WCAG-safe text legibility over any uploaded GIF (including bright or high-contrast frames) and preserve reduced-motion, keyboard focus, and heart-cursor behavior.
- **Non-goals:**
  - Changing the admin dashboard shell, category background upload workflow, homepage gallery grid columns, or project detail video embed layout.
  - Changing the public font on hero headings, Works cards, About page copy, or category project headings (those stay Helvetica per `DESIGN.md`).
- **Anti-goals:**
  - Leaving any visible vertical border, solid red slab, or boxy card edge cutting into full-bleed media.
  - Dropping text contrast below readable levels when a bright/flashing GIF plays behind the left rail.
  - Breaking existing desktop/mobile navigation parity, keyboard focus trapping, or heart-cursor hover targeting on `.sidebar a`.

## Approaches considered

1. **Option A — Borderless Floating Rail + Soft Edge Scrim (Chosen):** Unclip backdrops to `0 → 100vw`, remove the sidebar's background fill and `1px` right border, set the rail in small editorial serif (`Newsreader` via `next/font/google`, fallback `Georgia, serif`) centered mid-column, and layer a feathered horizontal edge scrim only when artwork (`home-backdrop` or `category-background`) sits behind the rail.
   - *Trade-off:* Keeps a persistent `200px` left content inset on desktop (versus a top bar), but preserves desktop spatial consistency across every page and adapts seamlessly to any uploaded GIF palette with minimal CSS complexity.
2. **Option B — Detached Frosted-Glass Rail:** Floating `20px`-rounded translucent `backdrop-filter` card. Bulletproof contrast over bright media, but feels more like app UI chrome than raw film-archive presentation and adds blur cost over animated GIFs.
3. **Option C — Floating Top Bar (Cinema Mode):** Collapses desktop sidebar into a top bar on category pages. Maximizes video width, but breaks desktop layout continuity between Home and Category pages.
4. **Option D — Whisper / Hover-Reveal Rail:** Dims rail to ~28% opacity until hover/focus. Maximizes focus during playback, but lowers discoverability and creates touch/hybrid friction.

## Design

### Typography & visual hierarchy (Desktop sidebar `> 932px`)

- **Font:** Load `Newsreader` (`subsets: ['latin']`, `style: ['normal', 'italic']`, `weight: ['400', '500', '600']`, `variable: '--font-editorial-serif'`) in `app/layout.tsx` and apply `font-family: var(--font-editorial-serif), Georgia, "Times New Roman", serif` to `.sidebar` (and `.mobile-menu nav` for typographic continuity if desired—or keep `.mobile-menu` aligned with the minimal serif links).
- **Scale & rhythm:**
  - Rail width: `200px` (slimmer than the old `224px`), fixed at `inset: 0 auto 0 0; z-index: 5;`, generous breathing room (`padding: 36px 24px 28px 30px`), zero border and zero paper-texture box.
  - Brand mark (`.side-brand`): `Love Exposure` in quiet editorial serif (`16px`, regular `400`, natural title casing, `color: rgb(255 255 255 / 86%)`, brightens to `#ffffff` on hover).
  - Primary navigation (`.sidebar nav`): vertically poised near the vertical center (`margin: auto 0`, nudged slightly above true center via balanced top/bottom flex spacing), `15px` serif, `gap: 12px`, **only 3 links**:
    - `Works` (`/#works` when Works is visible, otherwise `/`)
    - `About` (`/about`)
    - `Contact` (`https://ashantilovexposure.myportfolio.com/contact`)
  - **States:**
    - Active page (`aria-current="page"`): `#ffffff`, `font-weight: 600`, `font-style: italic` (clean editorial emphasis, no ugly clutter).
    - Inactive links: `rgb(255 255 255 / 56%)`, transitioning smoothly (`160ms ease`) to `#ffffff` on hover/focus, while keeping Love Exposure's subtle blood-splatter hover accent on fine pointers (adapted so it does not rely on the old opaque paper-mask `--splat-label-fill`).
    - Keyboard focus: preserves visible high-contrast `outline: 3px solid white; outline-offset: 5px;`.
  - **Bottom-left footnote (`.sidebar p` / metadata block):** Quiet `11px` serif (`rgb(255 255 255 / 56%)`), italic top line + subtle regular line (e.g., *Film & visual work* / `by Ashanti`), positioned with clear bottom padding (`28px`) so it reads like a gallery plate without crowding the viewport corner.

### Full-bleed backdrops & adaptive edge scrim

- **Unclipping backdrops:** Change `.public-content` on desktop (`> 932px`) from `margin-left: 224px` to `padding-left: 200px` while keeping `overflow: clip`.
  - `.category-background` (`position: fixed; inset: 0; z-index: 0`) now spans the full `0 → 100vw` viewport behind `.sidebar` with zero clipping seam.
  - `.public-content::before` (the subtle red-canvas paper texture) spans `0 → 100vw` seamlessly.
  - `.public-content > .home-view > .home-backdrop` extends across the full width on desktop (`left: -200px; width: calc(100% + 200px)` above `932px`), so the goldfish backdrop bleeds smoothly behind the floating rail while leaving any embedded preview untouched.
  - `.public-shell footer` offsets `left: 200px; right: 0` above `932px` (`left: 0` at `<= 932px`) so "Thank you for visiting." remains optically centered beneath the main content column.
- **Adaptive feathered edge scrim (`.sidebar::before`):**
  - Default (flat brand-red pages like `/about` or categories with no background GIF): `opacity: 0` (no dark wash needed—crisp white serif floats directly on `#be1c24`).
  - Homepage with goldfish backdrop (`.public-shell:has(.home-backdrop) .sidebar::before`): wide feathered left vignette (`width: 280px`, `linear-gradient(to right, rgb(22 4 6 / 48%) 0%, rgb(22 4 6 / 18%) 58%, transparent 100%)`).
  - Category with uploaded/local background GIF (`.public-shell:has(.category-background) .sidebar::before`): wide neutral cinema vignette (`width: 280px`, `linear-gradient(to right, rgb(6 8 12 / 64%) 0%, rgb(6 8 12 / 30%) 58%, transparent 100%)`) plus subtle `text-shadow: 0 1px 6px rgb(0 0 0 / 55%)` on sidebar text and subtle `text-shadow: 0 1px 4px rgb(0 0 0 / 60%)` on category project headings/copy over `.category-background`.

### Mobile navigation (`<= 932px`)

- Preserves the compact top header (logo left, hamburger trigger right) and full-viewport crimson dialog with Escape dismissal, focus trap, and focus restoration.
- Removes `Process`, `Gear`, and `Workspace` from the mobile menu as well, showing only `Works`, `About`, and `Contact` in the same editorial serif voice so desktop and mobile match.

## Builder calls & open notes

- **Font choice (proposal):** `Newsreader` via `next/font/google` (optical-size editorial serif designed specifically for small screen sizes, crisp regular + expressive italic, zero layout shift via `next/font`). Easy swap to `EB Garamond` or `Lora` if preferred.
- **Bottom-left footnote (proposal):** Keep it clean and site-wide (`Selected Archive` / `Film & visual work by Ashanti`) so `PublicShell` stays pure without needing per-route category data plumbing; optionally add a subtle `← All Works` link when `path.startsWith('/works/')` directly from `usePathname()` with zero backend changes.
- **Documentation & tests:** Update `DESIGN.md` (sidebar width, typography, navigation list, full-bleed backdrop guidance) and update `tests/e2e/public-visual.spec.ts` to assert `Process`, `Gear`, and `Workspace` are removed while verifying the 3 remaining links, full-bleed backdrop bounds, and borderless floating rail styling.

## Acceptance criteria

- On desktop (`> 932px`), `.sidebar` renders borderless (`border-right-width: 0px`) in editorial serif at the refined small scale, showing only `Works`, `About`, and `Contact`.
- Inside a category page with a background GIF, `.category-background` covers the full viewport (`x = 0` to viewport width) behind the floating sidebar with the soft edge scrim active and legible contrast.
- On the homepage, `.home-backdrop` spans edge-to-edge behind the floating sidebar with no vertical divider seam.
- On `/about` and categories without custom backgrounds, the sidebar floats cleanly over the red canvas with no hard border or unwanted dark box.
- Mobile menu (`<= 932px`) shows only `Works`, `About`, and `Contact`, and continues to pass focus trap, Escape dismissal, and shallow-viewport scroll checks.
- Reduced-motion preference, heart cursor on `.sidebar a`, and existing category background / project E2E suites remain green.
