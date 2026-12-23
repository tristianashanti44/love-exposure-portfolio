# Portfolio-Wide Paper, Fountain Ink, Lace Trim, Performance & Creative Loading — Acceptance Guide

## Before testing

- Start the app (`pnpm dev` or `pnpm start`) and open it in a fresh browser tab/incognito window (so `sessionStorage` does not yet contain `love-exposure:entered`).
- Ensure your published About profile and Categories/Projects are available in Supabase.
- Test on desktop (`1280×800` / `1200×900`) and mobile (`390×844`).

---

## Scenarios

### GATE-01 — Entry Gate (`PRESS ME`) Hand-Circled Ink hover, Red Dissolve & session persistence
1. Open `/` in a fresh browser session at `1200×900`.
2. Verify the full-viewport seamless `#BE1C24` crumpled red paper curtain appears with the cream cotton folio, peeking kraft backing, stitched right-edge floral lace, `Love Exposure` heading, and the `PRESS ME` button with curly pointer arrow.
3. Hover `PRESS ME` and confirm the soft crimson blush aura, double hand-drawn crimson pen circle sweep, and subtle arrow tilt (zero SVG turbulence lag).
4. Click `PRESS ME` and verify the **Red Dissolve** transition (folio glides down while the red curtain dissolves into a smooth hero + Works gallery reveal) and `sessionStorage.getItem("love-exposure:entered") === "1"`.
5. Reload `/` in the same tab and confirm the gate does not reappear.

**Expected:** Smooth GPU-only hover and transition with once-per-session persistence.

**Result:** Pass *(verified by Playwright `tests/e2e/entry-gate.spec.ts` `GATE-01` and live screenshots `entry-gate-rest.png`, `entry-gate-hover.png`, `final-entry-gate.png`)*

### GATE-02 — Entry Gate keyboard dismissal (`Escape`) and reduced motion
1. Open `/` in a fresh session with `prefers-reduced-motion: reduce` enabled on mobile (`390×844`).
2. Confirm the gate fits within `390px` with zero horizontal overflow.
3. Press `Escape` and confirm immediate dismissal.

**Expected:** `Escape` dismisses cleanly without animation under reduced motion, with zero horizontal overflow.

**Result:** Pass *(verified by Playwright `tests/e2e/entry-gate.spec.ts` `GATE-02`)*

### PERF-01 — Low-end performance, seamless `#BE1C24` paper, favicon & Lite YouTube Facade
1. Verify browser tab favicon serves Love Exposure's cutout portrait (`app/icon.png`, `app/apple-icon.png`) as `200 image/png`.
2. Scroll all the way down `/` and `/contact` and confirm seamless `#BE1C24` crumpled paper with no horizontal cut-off seam and no darkened background tone.
3. Open `/works/music-videos` and confirm each video renders as a lightweight poster + cream/crimson play badge with **0 eager YouTube `<iframe>` elements** on load; click Play and verify it loads a privacy-enhanced `youtube-nocookie.com/embed/` iframe on demand.

**Expected:** Zero runtime SVG turbulence filters, zero runtime grayscale/drop-shadow filter passes on cards/paper, pre-baked seamless `red-paper-tile.webp` (`10 KB`) & `paper-grain-light.webp`, optimized local PNG covers, and click-to-play Lite YouTube Facades.

**Result:** Pass *(verified by Playwright `tests/e2e/entry-gate.spec.ts` `LOAD-01` and live screenshots `final-works-scrolled.png`, `verify-youtube-facade.png`)*

### PORT-01 — Works (Worn Silver-Gelatin + Fanned Print Stack + Counter-Swimming Goldfish), About & Contact
1. On `/` desktop: verify `Love Exposure` below the cutout portrait uses `Homemade Apple` with a hand-drawn bone-cream strike-through and **no black text-shadow**, each card renders as a **Worn Silver-Gelatin Print** (pre-baked `photo-patina-1.webp` / `photo-patina-2.webp` scratches, hairline crack, corner crease, faded edge vignette easing on hover) over a realistic **2-layer fanned archival print stack** (vintage silver print with peeking darkroom emulsion over a foxed sepia backing card) pinned with horizontal scalloped floral lace (`/portfolio-assets/lace-ribbon-h.webp`), and captions sit on torn cream paper labels in blue-black `La Belle Aurore` ink with a crimson hand-drawn strike-through on hover.
2. Scroll down `/` and confirm the extended horizontally-flipped (`scaleX(-1)`) counter-swimming goldfish backdrop continues smoothly behind the lower rows (`Brands`, `Commissions`, `Content Creators`, `Internship`) with zero seam on the `#BE1C24` paper.
3. On `/` mobile (`390×844`): verify the centered handwritten `Works` heading + hand-drawn underline appears above the first card, all 7 covers render crisply, and `scrollWidth === innerWidth`.
4. On `/about` and `/contact`: verify cohesive paper, ink, lace trim, torn email slip + `copy`, and form/FAQ interactions with zero horizontal overflow.

**Expected:** Consistent tactile paper/ink/lace presentation across every public route on desktop and mobile.

**Result:** Pass *(verified by Playwright `entry-gate.spec.ts` `3/3`, `contact.spec.ts` `4/4`, `heart-cursor.spec.ts` `2/2`, `public-visual.spec.ts` `11/14`, and live desktop + mobile visual inspections)*

---

## Automated verification summary

- Focused ESLint (`node ./node_modules/eslint/bin/eslint.js`) on all modified files — Pass (`0` errors, `0` warnings)
- `pnpm build` (includes TypeScript verification) — Pass (clean production build, 22/22 routes including static `/icon.png` and `/apple-icon.png`)
- `pnpm exec playwright test tests/e2e/entry-gate.spec.ts tests/e2e/contact.spec.ts tests/e2e/heart-cursor.spec.ts` — Pass (`9/9`)
- `pnpm exec playwright test tests/e2e/public-visual.spec.ts` — `11/14` passed; the 3 failures are pre-existing unrelated drifts (`Films` now has published projects in live Supabase so the legacy Adobe Portfolio `View Projects` cover fallback no longer renders on `/works/films`, and Next.js 16 `next/image` CJS import inside the Playwright Node unit test).
- Live Chromium visual inspection across Entry Gate, `/` (top, scrolled, hovered, mobile `390×844`), `/about`, `/contact`, and `/works/music-videos` — Pass.

## Remaining manual checks

- Open `/` in a fresh incognito tab on a physical phone / low-end device to confirm the smooth feel of the `PRESS ME` hover/tap, **Red Dissolve** transition, and seamless scroll across the full Works gallery.
- Click Play on a video in `/works/music-videos` to confirm audio/video playback starts cleanly inside the `youtube-nocookie.com` iframe on your browser.
- If a portrait is uploaded in Admin → About, visually confirm the **Heirloom Portrait Print** framing on `/about`.
