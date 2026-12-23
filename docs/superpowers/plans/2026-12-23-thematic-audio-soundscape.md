# Thematic Audio Soundscape Implementation Plan

> **For agentic workers:** Use executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement an optimized Hybrid Mix analog-cinema soundscape (`CRT Static Brush` hover, `VHS Tape Splice` click, `CRT Tube Power` toggle, and `64 BPM Deep Cinema Sub` heartbeat) controlled by a minimal, text-free ECG waveform icon and hover/focus dark-glass micro-drawer across the public portfolio.

**Architecture:** Build a singleton lazy Web Audio + optional-foley engine in `lib/portfolio/sound-engine.ts`, wire a single `<SoundToggle />` client component with delegated `.public-shell` listeners inside `components/public/public-nav.tsx`, style the borderless ECG icon and micro-drawer in `app/globals.css`, and verify state transitions, persistence, reduced motion, YouTube suppression, and visual alignment with Playwright.

**Tech Stack:** Next.js App Router, React 19, native Web Audio API, CSS (`app/globals.css`), Playwright E2E.

**Spec:** [Thematic audio soundscape design](../specs/2026-12-23-thematic-audio-soundscape-design.md)

## Relevant Skills

- `impeccable` (`reference/craft-floor.md`) for borderless minimal craft, contrast, and rendered verification.
- `vercel-react-best-practices` for clean client lifecycle and passive event listeners.
- `accessibility` for `role="switch"`, `aria-pressed`, `aria-expanded`, keyboard focus, `Escape` dismissal, and `prefers-reduced-motion`.
- `acceptance-verify` for requirements audit and QA guide generation.

## Global Constraints

- Public routes only (never mount in `/admin`).
- Start muted by default on first visit (`heartbeat: false`, `uiEffects: false`), persisted under `localStorage` key `love-exposure:audio-prefs:v1`.
- Icon-only ECG button at rest (zero visible `"Sound"` text label).
- Zero audio file network requests while muted; optional drop-in foley files in `public/portfolio-assets/audio/` fetched at most once when enabled and memoized on 404/error.
- Do not commit, push, or deploy without explicit user authorization.

## Review Focus

- **YouTube playback clash:** Activating `.youtube-facade` or focusing an embedded `.youtube-player iframe` must immediately pause the 64 BPM heartbeat loop and resume cleanly only when navigating away (or manually re-enabling).
- **Zero-allocation & zero-leak lifecycle:** Single shared `AudioContext` + noise buffer, 10s pointer idle sleep, tab `visibilitychange` + `blur` pause, and full listener/timer cleanup on unmount.
- **Hover bridge ergonomics:** Moving the pointer from the ECG icon down into the dark-glass micro-drawer must not cross a gap that prematurely closes the drawer.
- **Mobile & desktop non-overlap:** Top-right on desktop (`> 932px`), beside `Menu` on tablet (`541–932px`), and top-left opposite `Menu` on phones (`<= 540px`), with `inert={open}` when the mobile nav dialog is open.
- **Hover deduplication:** Sweeping across nested spans/images inside a single link or card must fire `CRT Static Brush` once per element (with `65ms` cooldown), never machine-gunning.

---

## Task 1: Build Hybrid Mix Sound Engine & Optional Foley Slot Docs

**Files:**
- Create: `lib/portfolio/sound-engine.ts`
- Create: `public/portfolio-assets/audio/README.txt`

**Interfaces:**
- Produces: `AudioPrefs`, `AudioVisualState` (`'pulse' | 'sfx-only' | 'muted'`), `DEFAULT_AUDIO_PREFS`, `readAudioPrefs()`, `writeAudioPrefs(prefs)`, `getAudioVisualState(prefs)`, and `portfolioSoundEngine` singleton (`unlock()`, `playHover()`, `playClick()`, `playToggle(on)`, `setChannels({ heartbeat, uiEffects })`, `notifyPointerActivity()`, `setSuppressed(reason, active)`, `dispose()`).

- [ ] **Step 1: Implement `lib/portfolio/sound-engine.ts`**
  - Lazy Web Audio graph (`AudioContext` → `GainNode` → `DynamicsCompressorNode` → `destination`) + single cached 1.5s mono noise `AudioBuffer`.
  - Lazy optional foley loader for `/portfolio-assets/audio/{hover-crt,click-vhs,toggle-on,toggle-off,heartbeat}.mp3` that fetches each slot at most once on enable and memoizes missing/failed slots as `'missing'`.
  - Procedural presets: `CRT Static Brush` (`65ms` throttle), `VHS Tape Splice`, `CRT Tube Power` (on/off), and hardware-clock-scheduled `Deep Cinema Sub (64 BPM)` heartbeat with `SuppressionReason` set (`hidden | blur | reduced-motion | youtube | idle`) and 10s idle fade-out.
- [ ] **Step 2: Document optional drop-in foley filenames in `public/portfolio-assets/audio/README.txt`**

---

## Task 2: Build Icon-Only ECG Sound Toggle, Micro-Drawer, & PublicShell Integration

**Files:**
- Create: `components/public/sound-toggle.tsx`
- Modify: `components/public/public-nav.tsx`
- Modify: `app/globals.css`
- Modify: `DESIGN.md`

**Interfaces:**
- Consumes: `lib/portfolio/sound-engine.ts`.
- Produces: `<SoundToggle inert={open} />` rendered in `PublicShell` with `[data-audio-toggle]`, `[data-audio-state]`, `.sound-drawer`, and `role="switch"` controls for `Heartbeat` and `UI Effects`.

- [ ] **Step 1: Write failing Playwright E2E test `tests/e2e/thematic-audio.spec.ts` (TDD)**
  - Covers initial muted state, icon-only markup (no `"Sound"` text), zero audio requests before opt-in, master toggle click (`muted → pulse → muted`), hover/focus micro-drawer + `Escape` dismissal, independent `Heartbeat` off while `UI Effects` stays on (`sfx-only`), `localStorage` persistence across reload, single-attempt optional foley fallback (no repeated fetches), and mobile `390×844` drawer interaction.
- [ ] **Step 2: Run `tests/e2e/thematic-audio.spec.ts` to verify RED**
- [ ] **Step 3: Create `components/public/sound-toggle.tsx` and mount inside `components/public/public-nav.tsx`**
- [ ] **Step 4: Style `.sound-control`, ECG pulse/flatline states, hover bridge, dark-glass `.sound-drawer`, responsive mobile placement, and `prefers-reduced-motion` in `app/globals.css`**
- [ ] **Step 5: Update `DESIGN.md` with the thematic audio toggle pattern**
- [ ] **Step 6: Run `tests/e2e/thematic-audio.spec.ts` to verify GREEN**

---

## Task 3: Full Verification, Live Visual Inspection, & Acceptance Guide

**Files:**
- Create: `docs/qa/thematic-audio-soundscape-acceptance.md`

- [ ] **Step 1: Run `pnpm exec tsc --noEmit` and `pnpm lint`**
- [ ] **Step 2: Run Playwright suites (`thematic-audio.spec.ts`, `public-visual.spec.ts`, `heart-cursor.spec.ts`)**
- [ ] **Step 3: Capture and inspect live screenshots of resting ECG icon, expanded Micro-Drawer over Music Videos & Homepage, and mobile `390×844` layout**
- [ ] **Step 4: Write `docs/qa/thematic-audio-soundscape-acceptance.md` and report verification evidence**
