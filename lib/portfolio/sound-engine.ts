export type AudioChannelPrefs = {
  heartbeat: boolean;
  uiEffects: boolean;
};

export type AudioPrefs = AudioChannelPrefs & {
  lastActive: AudioChannelPrefs;
};

export type AudioVisualState = 'pulse' | 'sfx-only' | 'muted';

export type FoleySlot = 'hover' | 'click' | 'toggleOn' | 'toggleOff' | 'heartbeat';

export type SuppressionReason = 'hidden' | 'blur' | 'reduced-motion' | 'youtube' | 'idle' | 'mobile';

export const AUDIO_PREFS_STORAGE_KEY = 'love-exposure:audio-prefs:v1';

export const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  heartbeat: false,
  uiEffects: true,
  lastActive: { heartbeat: false, uiEffects: true },
};

const FOLEY_MANIFEST_URL = '/portfolio-assets/audio/manifest.json';
const FOLEY_BASE_URL = '/portfolio-assets/audio/';
const HEARTBEAT_BPM = 64;
const HEARTBEAT_PERIOD_SEC = 60 / HEARTBEAT_BPM; // 0.9375s
const SCHEDULER_TICK_MS = 220;
const SCHEDULER_LOOKAHEAD_SEC = 0.28;
const HOVER_COOLDOWN_MS = 65;
const IDLE_TIMEOUT_MS = 10_000;
const POINTER_ACTIVITY_THROTTLE_MS = 500;

export function getAudioVisualState(prefs: AudioChannelPrefs): AudioVisualState {
  if (prefs.heartbeat) return 'pulse';
  if (prefs.uiEffects) return 'sfx-only';
  return 'muted';
}

export function readAudioPrefs(): AudioPrefs {
  if (typeof window === 'undefined') return DEFAULT_AUDIO_PREFS;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_PREFS;
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    const heartbeat = Boolean(parsed.heartbeat);
    const uiEffects = Boolean(parsed.uiEffects);
    const lastHeartbeat =
      typeof parsed.lastActive?.heartbeat === 'boolean' ? parsed.lastActive.heartbeat : false;
    const lastUi =
      typeof parsed.lastActive?.uiEffects === 'boolean' ? parsed.lastActive.uiEffects : true;
    const lastActive =
      lastHeartbeat || lastUi
        ? { heartbeat: lastHeartbeat, uiEffects: lastUi }
        : { heartbeat: false, uiEffects: true };
    return { heartbeat, uiEffects, lastActive };
  } catch {
    return DEFAULT_AUDIO_PREFS;
  }
}

export function writeAudioPrefs(prefs: AudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

class PortfolioSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private heartbeatGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private foleyCache = new Map<FoleySlot, AudioBuffer>();
  private foleyLoaded = false;
  private foleyLoading = false;

  private heartbeatEnabled = false;
  private uiEffectsEnabled = false;
  private suppressed = new Set<SuppressionReason>();

  private schedulerTimer: number | null = null;
  private nextBeatTime = 0;
  private lastHoverAt = 0;

  private idleTimer: number | null = null;
  private lastActivityMark = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      const ctx = new AudioCtor();
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      const master = ctx.createGain();
      master.gain.value = 0.68;

      const hbGain = ctx.createGain();
      hbGain.gain.value = 1;

      hbGain.connect(master);
      master.connect(compressor);
      compressor.connect(ctx.destination);

      const length = Math.floor(ctx.sampleRate * 1.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        channel[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.heartbeatGain = hbGain;
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private warmFoley(): void {
    if (this.foleyLoaded || this.foleyLoading || typeof window === 'undefined') return;
    this.foleyLoading = true;
    void (async () => {
      try {
        const res = await fetch(FOLEY_MANIFEST_URL, { cache: 'force-cache' });
        if (!res.ok) return;
        const manifest = (await res.json()) as Partial<Record<FoleySlot, string>>;
        const slots: FoleySlot[] = ['hover', 'click', 'toggleOn', 'toggleOff', 'heartbeat'];
        await Promise.all(
          slots.map(async (slot) => {
            const filename = manifest[slot];
            if (!filename || typeof filename !== 'string' || filename.includes('..') || filename.includes('/')) {
              return;
            }
            try {
              const fileRes = await fetch(FOLEY_BASE_URL + encodeURIComponent(filename), {
                cache: 'force-cache',
              });
              if (!fileRes.ok) return;
              const arrayBuf = await fileRes.arrayBuffer();
              const ctx = this.ctx;
              if (!ctx) return;
              const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
              this.foleyCache.set(slot, decoded);
            } catch {
              // Fall back cleanly to procedural synthesis for this slot.
            }
          }),
        );
      } catch {
        // Manifest unavailable — procedural synthesis remains active.
      } finally {
        this.foleyLoaded = true;
        this.foleyLoading = false;
      }
    })();
  }

  private playBuffer(slot: FoleySlot, atTime: number, gainPeak: number, target?: AudioNode): boolean {
    const buffer = this.foleyCache.get(slot);
    if (!buffer || !this.ctx || !this.masterGain) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainPeak, atTime);
    src.connect(g);
    g.connect(target ?? this.masterGain);
    src.start(atTime);
    return true;
  }

  private synthNoise(
    start: number,
    dur: number,
    freq: number,
    q: number,
    gainPeak: number,
    type: BiquadFilterType = 'bandpass',
    target?: AudioNode,
  ): void {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.setValueAtTime(q, start);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.004, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(target ?? this.masterGain);
    src.start(start, Math.random() * 0.8, dur + 0.01);
  }

  private synthTone(
    start: number,
    dur: number,
    fStart: number,
    fEnd: number,
    gainPeak: number,
    wave: OscillatorType = 'sine',
    lpFreq?: number,
    target?: AudioNode,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(fStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(18, fEnd), start + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gainPeak, start + Math.min(0.008, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    if (lpFreq) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpFreq, start);
      osc.connect(lp);
      lp.connect(g);
    } else {
      osc.connect(g);
    }
    g.connect(target ?? this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.015);
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.warmFoley();
    this.syncHeartbeatLoop();
  }

  setChannels({ heartbeat, uiEffects }: AudioChannelPrefs): void {
    this.heartbeatEnabled = heartbeat;
    this.uiEffectsEnabled = uiEffects;
    this.syncHeartbeatLoop();
  }

  setSuppressed(reason: SuppressionReason, active: boolean): void {
    const had = this.suppressed.has(reason);
    if (had === active) return;
    if (active) this.suppressed.add(reason);
    else this.suppressed.delete(reason);
    this.syncHeartbeatLoop();
  }

  notifyPointerActivity(): void {
    if (!this.heartbeatEnabled) return;
    const now = performance.now();
    if (this.suppressed.has('idle')) {
      this.suppressed.delete('idle');
      this.syncHeartbeatLoop();
    }
    if (now - this.lastActivityMark < POINTER_ACTIVITY_THROTTLE_MS && this.idleTimer !== null) {
      return;
    }
    this.lastActivityMark = now;
    this.armIdleTimer();
  }

  private armIdleTimer(): void {
    if (typeof window === 'undefined') return;
    if (this.idleTimer !== null) window.clearTimeout(this.idleTimer);
    if (!this.heartbeatEnabled) {
      this.idleTimer = null;
      return;
    }
    this.idleTimer = window.setTimeout(() => {
      this.idleTimer = null;
      if (this.heartbeatEnabled) {
        this.setSuppressed('idle', true);
      }
    }, IDLE_TIMEOUT_MS);
  }

  private scheduleHeartbeatBeat(atTime: number): void {
    if (!this.ctx || !this.heartbeatGain) return;
    if (this.playBuffer('heartbeat', atTime, 0.52, this.heartbeatGain)) return;
    // Deep Cinema Sub (64 BPM): warm felt-not-heard lub-dub
    const dubDelay = 0.245;
    this.synthTone(atTime, 0.14, 68, 34, 0.52, 'sine', 148, this.heartbeatGain);
    this.synthNoise(atTime, 0.045, 108, 0.9, 0.095, 'lowpass', this.heartbeatGain);
    this.synthTone(atTime + dubDelay, 0.12, 58, 30, 0.37, 'sine', 132, this.heartbeatGain);
    this.synthNoise(atTime + dubDelay, 0.035, 92, 0.9, 0.065, 'lowpass', this.heartbeatGain);
  }

  private tickScheduler = (): void => {
    if (!this.ctx || !this.heartbeatEnabled || this.suppressed.size > 0) {
      this.stopHeartbeatLoop();
      return;
    }
    if (this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    // Guard against background tab throttling causing burst catch-up beats.
    if (this.nextBeatTime < now - 0.1) {
      this.nextBeatTime = now + 0.05;
    }
    while (this.nextBeatTime < now + SCHEDULER_LOOKAHEAD_SEC) {
      this.scheduleHeartbeatBeat(this.nextBeatTime);
      this.nextBeatTime += HEARTBEAT_PERIOD_SEC;
    }
  };

  private syncHeartbeatLoop(): void {
    const shouldRun = this.heartbeatEnabled && this.suppressed.size === 0;
    if (!shouldRun) {
      this.stopHeartbeatLoop();
      return;
    }
    const ctx = this.ctx;
    if (!ctx || !this.heartbeatGain) return;
    const now = ctx.currentTime;
    this.heartbeatGain.gain.cancelScheduledValues(now);
    this.heartbeatGain.gain.setValueAtTime(Math.max(0.001, this.heartbeatGain.gain.value), now);
    this.heartbeatGain.gain.linearRampToValueAtTime(1, now + 0.09);

    if (this.schedulerTimer === null) {
      this.nextBeatTime = now + 0.06;
      this.tickScheduler();
      this.schedulerTimer = window.setInterval(this.tickScheduler, SCHEDULER_TICK_MS);
    }
    this.armIdleTimer();
  }

  private stopHeartbeatLoop(): void {
    if (this.schedulerTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    if (!this.heartbeatEnabled && this.idleTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
    if (this.ctx && this.heartbeatGain) {
      const now = this.ctx.currentTime;
      this.heartbeatGain.gain.cancelScheduledValues(now);
      this.heartbeatGain.gain.setValueAtTime(this.heartbeatGain.gain.value, now);
      this.heartbeatGain.gain.linearRampToValueAtTime(0.0001, now + 0.16);
    }
  }

  /** CRT Static Brush — 40ms soft high-band analog hiss */
  playHover(): void {
    if (!this.uiEffectsEnabled || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < HOVER_COOLDOWN_MS) return;
    this.lastHoverAt = nowMs;

    const t = this.ctx.currentTime;
    if (this.playBuffer('hover', t, 0.25)) return;
    this.synthNoise(t, 0.042, 4200, 1.3, 0.082);
    this.synthTone(t, 0.035, 120, 118, 0.036, 'sine');
  }

  /** VHS Tape Splice — deep analog thunk + subtle hiss */
  playClick(): void {
    if (!this.uiEffectsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (this.playBuffer('click', t, 0.42)) return;
    this.synthTone(t, 0.07, 165, 48, 0.34, 'sine', 260);
    this.synthNoise(t + 0.008, 0.024, 980, 1.8, 0.2);
    this.synthNoise(t + 0.026, 0.045, 3200, 1.0, 0.052);
  }

  /** CRT Tube Power — warm power-on swell / degauss off (only when UI Effects are enabled) */
  playToggle(on: boolean): void {
    if (!this.uiEffectsEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const slot: FoleySlot = on ? 'toggleOn' : 'toggleOff';
    if (this.playBuffer(slot, t, 0.38)) return;
    if (on) {
      this.synthTone(t, 0.18, 110, 210, 0.16, 'sine', 420);
      this.synthNoise(t, 0.14, 3800, 1.2, 0.058);
    } else {
      this.synthTone(t, 0.16, 260, 48, 0.22, 'sine', 380);
      this.synthNoise(t, 0.06, 2600, 1.4, 0.048);
    }
  }

  dispose(): void {
    this.heartbeatEnabled = false;
    this.uiEffectsEnabled = false;
    this.suppressed.clear();
    this.stopHeartbeatLoop();
    if (this.idleTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = null;
    }
  }
}

export const portfolioSoundEngine = new PortfolioSoundEngine();
