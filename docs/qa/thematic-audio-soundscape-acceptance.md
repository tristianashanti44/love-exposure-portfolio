# Thematic Audio Soundscape & Stationery Audio Toggle — Acceptance Guide

## Before testing

- Start the local Next.js app (`pnpm dev`, e.g., `http://localhost:3001`).
- Clear `localStorage` (`love-exposure:audio-prefs:v1`) to test first-visit defaults.
- Verify on desktop (`1440×900` / `1200×900`) and mobile (`390×844`), across `/`, `/works/music-videos`, `/about`, and `/contact`.

---

## Scenarios

### AUDIO-01 — Default state (Heartbeat off, UI Effects on), recognizable icon-only toggle, & zero fetches before gesture
1. Open `/` in a fresh session and enter past the Entry Gate (`PRESS ME`).
2. Inspect the torn cream paper speaker + ECG tab in the upper-right corner and check Network requests.

**Expected:** Zero requests are made to `/portfolio-assets/audio/` prior to the visitor's first gesture (`PRESS ME`). After entering, the toggle displays the indigo speaker + crisp sound waves (`data-audio-state="sfx-only"`, `aria-pressed="true"`) with zero `"Sound"` text, indicating `UI Effects` is active by default and `Heartbeat` is off.

**Result:** Pass *(verified by Playwright `thematic-audio.spec.ts`)*

### AUDIO-02 — Master toggle & Hybrid Mix manifest loading
1. Click the top-right torn cream paper audio tab to enable sound.
2. Click it again to mute.

**Expected:** Enabling switches the tab to crimson ink with a 64 BPM pulsing ECG wave (`data-audio-state="pulse"`), plays `CRT Tube Power` (warm power-on swell), and fetches `/portfolio-assets/audio/manifest.json` once (`200 OK`, zero 404 console errors). Clicking again plays the CRT degauss off drop and returns to muted (`data-audio-state="muted"`) without refetching.

**Result:** Pass *(verified by Playwright `thematic-audio.spec.ts`)*

### AUDIO-03 — Stationery micro-drawer independent channel controls & persistence
1. Hover or focus the top-right audio tab while sound is enabled.
2. Click `Heartbeat` (`role="switch"`) to mute only the heartbeat while leaving `UI Effects` circled/active.
3. Press `Escape`, then reload the page.

**Expected:** Hover/focus reveals the torn cream cotton & lace stationery micro-drawer with handwritten `Heartbeat` and `UI Effects` switches circled in dried-crimson ink when active and struck through when off. Muting only `Heartbeat` switches the top tab to indigo speaker + crisp sound arcs (`data-audio-state="sfx-only"`), stops the 64 BPM heartbeat loop, keeps `CRT Static Brush` hovers and `VHS Tape Splice` clicks working, dismisses the drawer on `Escape`, and persists across reload.

**Result:** Pass *(verified by Playwright `thematic-audio.spec.ts` and live desktop screenshots)*

### AUDIO-04 — Mobile touch placement & interaction
1. Open `/` at `390×844` with touch emulation.
2. Tap the top-left audio tab, toggle `UI Effects`, and tap outside on the page.

**Expected:** The audio tab sits on the top-left opposite the `Menu` button with zero overlap, stays tappable above `.mobile-header` (`z-index: 18`) and beneath `.mobile-menu` (`z-index: 20`), opens the stationery micro-drawer cleanly, toggles channels on tap, and closes on outside tap.

**Result:** Pass *(verified by Playwright `thematic-audio.spec.ts` and `live-audio-mobile.png`)*

### AUDIO-05 — Heartbeat optimization, YouTube suppression, & reduced motion
1. Enable sound on `/works/music-videos`, listen to the 64 BPM heartbeat, then click Play on a YouTube video.
2. Switch browser tabs (`visibilitychange`), leave the cursor idle for >10s, or enable `prefers-reduced-motion: reduce`.

**Expected:** Heartbeat smoothly pauses as soon as a YouTube embed activates, when the tab is hidden or blurred, after 10 seconds of pointer idle, or when `prefers-reduced-motion: reduce` is enabled—resuming seamlessly on pointer activity or when navigating away from the video player.

**Result:** Partial *(state suppression, `HeartCursor` coexistence, and reduced-motion rules verified in code/Playwright; audible listening check over live speakers remains a quick human check)*

---

## Automated verification summary

- `pnpm exec tsc --noEmit` — Pass (`0` errors)
- `pnpm lint` — Pass (`0` errors)
- `pnpm exec playwright test tests/e2e/thematic-audio.spec.ts` — Pass (`3/3`)
- `pnpm exec playwright test tests/e2e/heart-cursor.spec.ts` — Pass (`2/2`)
- `pnpm exec playwright test tests/e2e/public-visual.spec.ts -g "editorial floating sidebar|mobile menu|shallow mobile"` — Pass (`3/3`)

## Remaining manual checks

- Listen on headphones/speakers to confirm the balance and warmth of **CRT Static Brush** (hover), **VHS Tape Splice** (click), **CRT Tube Power** (toggle), and **Deep Cinema Sub (64 BPM)** (heartbeat).
- Click Play on a Music Video while Heartbeat is active to confirm the heartbeat pauses cleanly without competing with the track.
- Optionally drop real recorded `.mp3`/`.wav` foley clips into `public/portfolio-assets/audio/` and register them in `public/portfolio-assets/audio/manifest.json` whenever you want to swap any procedural slot for recorded foley.
