# Thematic Audio Soundscape & Minimal ECG Sound Toggle Design

## Intent

Add a cohesive, analog-cinema soundscape to the public Love Exposure portfolio—combining **CRT Static Brush** hovers, **VHS Tape Splice** clicks/navigation, **CRT Tube Power** toggle feedback, and an optimized **64 BPM Deep Cinema Sub** heartbeat loop—controlled by a minimal, text-free **ECG waveform icon** in the upper-right that reveals a subtle dark-glass **Micro-Drawer** with independent `Heartbeat` and `UI Effects` switches.

## Goals, non-goals, and anti-goals

- **Goals:**
  - Deliver an unmistakable analog-cinema / CRT / visceral-heart audio layer that fits Love Exposure's visual identity without adding heavy dependencies or slowing page loads.
  - Use a **Hybrid Mix** engine: zero-latency procedural Web Audio synthesis by default, with lazy drop-in support for real foley files in `public/portfolio-assets/audio/` (`hover-crt.mp3`, `click-vhs.mp3`, `toggle-on.mp3`, `toggle-off.mp3`, `heartbeat.mp3`) and automatic procedural fallback when files are absent.
  - Keep the Sound Toggle ultra-minimal and borderless: **ECG waveform icon only** (no `Sound` label) at rest, revealing a quiet dark-glass micro-drawer on hover/focus (and touch tap) with independent `Heartbeat` and `UI Effects` switches so visitors can mute the heartbeat while keeping UI effects, or mute everything.
  - Heavily optimize runtime performance and listening ergonomics—especially the 64 BPM heartbeat loop (hardware-clock scheduling, zero per-event buffer allocations, auto-pause on YouTube playback, tab blur/hidden, reduced motion, and cursor idle).
- **Non-goals:**
  - Adding sound effects to the `/admin` CMS routes.
  - Bundling heavy audio libraries (e.g., Howler.js, Tone.js) or preloading external audio files on initial page load before the user opts in.
  - Changing the layout of the floating left navigation rail (`Works`, `About`, `Contact`).
- **Anti-goals:**
  - Playing unexpected audio before user interaction or violating browser autoplay policies.
  - Letting the 64 BPM heartbeat sub-bass clash with an active YouTube Music Video or Film embed.
  - Re-requesting missing optional foley files (`404`) repeatedly on every hover or beat, or leaking `AudioContext` timers/listeners on unmount.
  - Breaking `HeartCursor`'s `cursor: none` behavior, keyboard accessibility, or `prefers-reduced-motion: reduce`.

## Approaches considered

1. **Hybrid Mix (Procedural Web Audio + Lazy Optional Foley) + Icon-Only ECG Micro-Drawer (Chosen):**
   - Synthesizes all 4 selected presets with a single shared `AudioContext`, compressor, and cached noise buffer (`0ms` latency, ~3 KB), while checking optional drop-in foley files in `public/portfolio-assets/audio/` once on first enable and caching decoded `AudioBuffer`s in memory.
   - *Trade-off:* Slightly more engine state than pure procedural alone (slot cache + graceful 404 memoization), but delivers immediate zero-lag sound today and lets real recorded foley drop straight in without code changes later.
2. **Pure Procedural Web Audio:** Smallest code footprint, but cannot swap in recorded analog room foley later without refactoring.
3. **Pure Preloaded Foley Files:** Authentic room acoustics, but requires authoring/hosting audio assets up front and introduces network latency/failure modes for rapid 40ms hover ticks.

## Design

### Sound palette & Hybrid Mix engine (`lib/portfolio/sound-engine.ts`)

- **Singleton lazy engine (public routes only):**
  - Instantiates `AudioContext`, a gentle `DynamicsCompressorNode` (threshold `-14dB`, ratio `4`), a `GainNode` master bus, and **one** 1.5s mono noise `AudioBuffer` lazily on first user-triggered enable. Zero Web Audio nodes or network requests exist while muted.
  - **Optional drop-in foley loader:** Maps the 5 slots to `/portfolio-assets/audio/{hover-crt,click-vhs,toggle-on,toggle-off,heartbeat}.mp3`. When sound is first enabled, fetches each slot **at most once** with `cache: "force-cache"` and decodes via `decodeAudioData`. Missing (`404`) or unparseable slots are permanently marked procedural-only for the session so zero redundant requests occur.
- **Procedural presets (exact auditioned selections + fallback):**
  - **Hover (`CRT Static Brush`):** `40ms` band-passed noise (`4200Hz`, Q `1.3`) + whisper `120Hz` micro-hum, guarded by a `65ms` throttle cooldown and deduplicated per hovered element so sweeping across cards never stutters.
  - **Click / Link / Page Transition (`VHS Tape Splice`):** Deep warm low-passed thunk (`165Hz → 48Hz`, `70ms`) + brief tape-head clack (`980Hz` bandpass `24ms`) + subtle `45ms` filtered hiss tail.
  - **Toggle (`CRT Tube Power`):** Warm power-on swell (`110Hz → 210Hz` low-passed sine + soft static breath over `180ms`) when enabling; gentle CRT degauss drop (`260Hz → 48Hz` over `160ms`) when muting.
  - **Heartbeat (`Deep Cinema Sub`, 64 BPM):** Hardware-clock scheduled *lub-dub* (`lub`: `68Hz → 34Hz` low-passed at `150Hz` + subtle low-pass thud; `dub` `245ms` later: `58Hz → 30Hz` at `72%` gain) repeating every `937.5ms`.

### Heartbeat optimization & smart pause rules

- **Drift-free scheduling:** Schedules beats slightly ahead on `AudioContext.currentTime` (`lookahead`) driven by a single lightweight timer, avoiding audio jitter and preventing bursts after background tab throttling.
- **Automatic pause / duck conditions (zero wasted CPU or clashing audio):**
  1. **YouTube playback protection:** Whenever a visitor activates a `.youtube-facade` button or a `.youtube-player iframe` is present/focused on the page, the heartbeat pauses immediately so sub-bass never competes with Music Videos or Films. Navigating away from the active player resumes the heartbeat smoothly if still enabled.
  2. **Tab / window lifecycle:** Immediately suspends/pauses on `document.hidden` (`visibilitychange`) and `window` `blur`; resumes cleanly on `focus` / visible.
  3. **Idle sleep (`10s`):** If the pointer is idle for 10 seconds (e.g., reading About or watching media), the heartbeat softly fades out and pauses its timer; the next pointer movement wakes it seamlessly.
  4. **Reduced motion (`prefers-reduced-motion: reduce`):** Disables the continuous heartbeat loop and decorative ECG pulse animation while still honoring explicit user clicks on `UI Effects` if they manually opt in.

### Minimal icon-only ECG Sound Toggle & Micro-Drawer (`components/public/sound-toggle.tsx`)

- **Placement:**
  - Desktop (`> 932px`): Fixed upper-right (`top: 28px; right: 32px; z-index: 6;`), completely borderless—balancing the minimal floating left nav rail without touching it.
  - Mobile (`<= 932px`): Integrated cleanly into `.mobile-header` (left of the hamburger `Menu` button, or top-left opposite `Menu` at `<= 540px`) with a comfortable `44×44px` tap target.
- **Visual states (ECG waveform icon ONLY — no `Sound` text):**
  - **Heartbeat + UI On (or Heartbeat On):** Crisp white SVG ECG trace (`___/\__/\___`, `30×14px`) gently glowing on the `64 BPM` (`937.5ms`) lub-dub cadence (`data-audio-state="pulse"`).
  - **UI Effects On, Heartbeat Muted:** Crisp bright white flatline (`________`, `~88%` opacity, `data-audio-state="sfx-only"`), immediately communicating "heartbeat flatlined, UI sound still active."
  - **All Muted:** Dimmed flatline (`________`, `~42%` opacity, `data-audio-state="muted"`).
  - Subtle `filter: drop-shadow(0 1px 6px rgb(0 0 0 / 60%))` keeps the hairline SVG crisp over both the red goldfish canvas and bright CRT static.
- **Interaction model:**
  - **Main ECG button (`aria-label` reflects state, e.g., `"Audio controls: muted"` / `"Audio controls: active"`):**
    - On desktop/keyboard: Clicking immediately toggles **Master Sound** (muting both channels while remembering the last active channel combination, or restoring it—defaulting to both `Heartbeat` + `UI Effects` on first enable) and plays `CRT Tube Power`.
    - Hovering or focusing within the toggle wrapper reveals the quiet dark-glass **Micro-Drawer** directly underneath (with an invisible hover bridge so the pointer never drops hover moving downward).
    - On touch (`pointerType === 'touch'`): Tapping opens/closes the Micro-Drawer cleanly (and if everything was muted, can either open directly so the user taps `Heartbeat` / `UI Effects` or includes a subtle 1-tap toggle). Pressing `Escape` or tapping outside closes the drawer.
  - **Micro-Drawer contents:** Subtle translucent dark glass (`background: rgb(8 10 14 / 62%); backdrop-filter: blur(10px); border: 1px solid rgb(255 255 255 / 14%); border-radius: 10px; padding: 8px 10px`) containing **two quiet inline switches** (`role="switch"`):
    1. `Heartbeat` — toggles only the 64 BPM heartbeat (`aria-checked={heartbeat}`)
    2. `UI Effects` — toggles only `CRT Static Brush` hovers + `VHS Tape Splice` clicks (`aria-checked={uiEffects}`)
    - Muted switches appear dimmed with subtle strikethrough (echoing Love Exposure's typographic signature); active switches appear crisp white italic.

### Event delegation & persistence (`components/public/public-nav.tsx`)

- Mount `<SoundToggle />` (and its lightweight delegated listener hook) inside `PublicShell` so it spans every public page (`/` Home, `/about`, `/contact`, `/works/[slug]`, `/works/[slug]/projects/[projectId]`) while staying completely absent from `/admin`.
- Delegated listeners on `.public-shell`:
  - `pointerover` (fine mouse pointers only, throttled `65ms`, deduplicated by closest interactive element): triggers `CRT Static Brush` on `a[href], button:not([data-audio-control])`.
  - `click`: triggers `VHS Tape Splice` on `a[href], button:not([data-audio-control])`.
- Persist `{ heartbeat: boolean; uiEffects: boolean; lastActive: { heartbeat: boolean; uiEffects: boolean } }` in `localStorage` under `love-exposure:audio-prefs:v1`, defaulting to **muted (`heartbeat: false, uiEffects: false`)** on first visit (respectful opt-in for a film/music-video portfolio; remembers preferences across page reloads while safely waiting for the first user click to resume the browser's `AudioContext` if previously enabled).

## Builder calls & open notes

- **Default state on first visit (proposal):** Start muted (dimmed flatline icon) so first-time visitors are never startled or interrupted while opening a music video; persist opt-in in `localStorage`.
- **Optional foley directory:** Document the 5 drop-in filenames in `public/portfolio-assets/audio/README.txt` (or inline code comment) so real foley `.mp3` clips can be dropped in anytime without touching TypeScript.
- **No changes to `HeartCursor` sprite:** Keep `components/public/heart-cursor.tsx` isolated and clean; `SoundToggle` / `sound-engine.ts` observes pointer activity independently so existing `heart-cursor.spec.ts` assertions remain completely untouched.

## Acceptance criteria

- On initial visit (clean `localStorage`), audio starts muted, renders the icon-only dimmed flatline ECG button (zero visible `"Sound"` label at rest), and makes zero audio file network requests.
- Hovering or focusing the ECG button reveals the dark-glass Micro-Drawer containing `Heartbeat` and `UI Effects` switches (`role="switch"`), and pressing `Escape` dismisses it.
- Clicking the ECG button enables audio (`data-audio-state="pulse"` with pulsing ECG trace), plays `CRT Tube Power`, and clicking again mutes all audio (`data-audio-state="muted"`).
- Toggling `Heartbeat` off while keeping `UI Effects` on transitions the icon to bright flatline (`data-audio-state="sfx-only"`), stops the heartbeat scheduler, and keeps hover/click sounds working.
- Preferences persist across reloads in `localStorage`.
- Heartbeat auto-pauses when `document.hidden` becomes true, when `prefers-reduced-motion: reduce` is active, when idle, or when a `.youtube-player iframe` is activated.
- Desktop and mobile layouts (`1440×900`, `1200×900`, `390×844`) keep the icon crisp and non-overlapping, and all existing `public-visual.spec.ts` and `heart-cursor.spec.ts` tests remain green.
