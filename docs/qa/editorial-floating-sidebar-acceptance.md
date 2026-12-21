# Editorial Floating Sidebar — Acceptance Guide

## Before testing

- Start the local Next.js app (`pnpm dev`, reachable at `http://localhost:3000`).
- Ensure the local portfolio database has:
  - Published homepage with the hero goldfish backdrop enabled.
  - At least one published category with a background GIF uploaded or selected (e.g., `/works/music-videos`).
  - Published About page (`/about`).
- Test on desktop width `> 932px` (e.g., `1440×900` or `1200×900`) and mobile width `<= 932px` (e.g., `390×844`).

---

## Scenarios

### NAV-01 — Pruned navigation links on desktop and mobile
1. Open `/` at `1200×900` and inspect the left floating rail (`Main navigation`).
2. Resize to `390×844` and tap the `Menu` button to open the mobile navigation dialog.

**Expected:** Both desktop and mobile navigation display only **Works**, **About**, and **Contact**. `Process`, `Gear`, and `Workspace` do not appear anywhere.

**Result:** Pass *(verified by Playwright `public-visual.spec.ts` and live desktop/mobile renders)*

### NAV-02 — Borderless editorial serif rail on the Homepage
1. Open `/` at desktop width (`1440×900` or `1200×900`).
2. Inspect the left rail typography, borders, and goldfish hero backdrop.

**Expected:** The sidebar renders at `200px` wide with no vertical border (`border-right-width: 0px`) in the `Newsreader` editorial serif (`16px` title-case `Love Exposure`, mid-column `15px` nav links with `Works` in bold italic white and inactive links dimmed). The goldfish backdrop spans full-bleed (`x <= 0`, full viewport width) behind the rail with a subtle feathered left-edge scrim.

**Result:** Pass *(verified by Playwright `editorial floating sidebar stays borderless over full-bleed backdrops` and `live-home-desktop.png`)*

### NAV-03 — Full-bleed category background GIF behind floating rail
1. Open a category page that has a background GIF configured (e.g., `/works/music-videos`) at desktop width.
2. Inspect the left rail, background bounds, and bottom-left footnote.

**Expected:** The background GIF covers the entire viewport (`x = 0` to viewport width) behind the borderless floating rail with no red strip or hard divider line. A soft neutral dark edge scrim (`pointer-events: none`) keeps navigation legible, and a subtle `All Works` back link appears in the bottom-left footnote.

**Result:** Pass *(verified by Playwright `editorial floating sidebar stays borderless over full-bleed backdrops` and `live-category-desktop.png`)*

### NAV-04 — Clean red-canvas appearance on About (no unwanted edge box)
1. Open `/about` at desktop width.
2. Inspect the left rail background and active state.

**Expected:** `About` is highlighted in crisp bold italic white while `Works` and `Contact` are muted. The rail floats directly on the textured brand-red canvas with no dark edge vignette (`opacity: 0`) and no vertical divider.

**Result:** Pass *(verified by Playwright `editorial floating sidebar stays borderless over full-bleed backdrops` and `live-about-desktop.png`)*

### NAV-05 — Interactive hover, heart cursor, and keyboard focus
1. On desktop `/`, hover across `.sidebar a` links and press `Tab` through the navigation.
2. On mobile (`390×844` and shallow `667×300`), open `Menu`, test `Shift+Tab`, verify link reachability, and press `Escape`.

**Expected:** Hovering links keeps the serif text legible and triggers the custom heart cursor (`cursor: none` with normal motion, native cursor with reduced motion). Keyboard focus shows a crisp white outline, and the mobile dialog traps focus, scrolls on shallow viewports, and returns focus to `Menu` on `Escape`.

**Result:** Pass *(verified by Playwright `heart-cursor.spec.ts` and `public-visual.spec.ts`)*

### NAV-06 — Reduced motion & bright-frame contrast check
1. Enable `prefers-reduced-motion: reduce` and visit `/` and `/works/music-videos`.
2. Switch back to normal motion and watch animated category GIFs play behind the floating rail.

**Expected:** Reduced motion disables decorative hover/opacity transitions and keeps static still backdrops; normal motion keeps nav labels and category headings readable across bright or animated frames.

**Result:** Partial *(reduced-motion cursor/still rules verified automatically; subjective contrast over future custom bright/white GIFs remains a quick human check)*

---

## Automated verification summary

- `pnpm exec tsc --noEmit` — Pass (`0` errors)
- `pnpm lint` — Pass (`0` errors)
- `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "editorial floating sidebar|mobile menu|shallow mobile"` — Pass (`3/3`)
- `pnpm exec playwright test tests/e2e/heart-cursor.spec.ts` — Pass (`2/2`)
- `pnpm exec playwright test tests/e2e/public-read.spec.ts` — Pass (`5/5`)
- Local-Supabase-gated suites (`about.spec.ts`, `category-background.spec.ts`, `public-projects.spec.ts`) — Skipped in this run because `localAdminAvailable` requires the isolated local Supabase test stack (`4 skipped`).
- Note on pre-existing seed assertion in `tests/e2e/public-visual.spec.ts` (`desktop navigation`): all navigation assertions (`Works`, `About`, `Contact`, removal of `Process`/`Gear`/`Workspace`, and `.sidebar-back` on `/works/films`) pass; line 62 (`View Projects` link on `/works/films`) expects the seeded `projectUrl` fixture rather than a custom local DB record without `projectUrl`.

## Remaining manual checks

- Upload or test a very bright / high-contrast daylight GIF on a category page to confirm the left edge scrim (`rgb(6 8 12 / 64%)`) feels strong enough for your taste.
- Hover `Works`, `About`, and `Contact` on desktop with a mouse to confirm the blood-splatter hover + editorial serif feel matches your creative vision.
- Verify on a real mobile phone that the pruned 3-link editorial serif menu feels balanced at portrait and landscape heights.
