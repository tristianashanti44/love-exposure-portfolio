"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  DEFAULT_AUDIO_PREFS,
  getAudioVisualState,
  portfolioSoundEngine,
  readAudioPrefs,
  writeAudioPrefs,
  type AudioPrefs,
} from '@/lib/portfolio/sound-engine';
import {
  BG_MOTION_EVENT,
  resolveBgMotionPaused,
  writeBgMotionPaused,
} from '@/lib/portfolio/motion-prefs';

const INTERACTIVE_SELECTOR = 'a[href], button:not([data-audio-control])';

export function SoundToggle({ inert }: { inert?: boolean }) {
  const [prefs, setPrefs] = useState<AudioPrefs>(DEFAULT_AUDIO_PREFS);
  const [bgMotionPaused, setBgMotionPaused] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const lastHoveredElRef = useRef<Element | null>(null);
  const suppressFocusOpenRef = useRef<boolean>(false);
  const path = usePathname();

  const effectiveHeartbeat = isMobileView ? false : prefs.heartbeat;
  const visualState = getAudioVisualState({ heartbeat: effectiveHeartbeat, uiEffects: prefs.uiEffects });
  const anyActive = effectiveHeartbeat || prefs.uiEffects;

  // Hydrate persisted audio and background-motion preferences once on client mount.
  useEffect(() => {
    const saved = readAudioPrefs();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Hydrating localStorage preferences after mount avoids SSR mismatch.
    setPrefs(saved);
    setBgMotionPaused(resolveBgMotionPaused());
    setHydrated(true);

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileMedia = window.matchMedia('(max-width: 932px), (hover: none) and (pointer: coarse)');
    const syncBgMotion = () => setBgMotionPaused(resolveBgMotionPaused());
    const syncMobile = () => {
      const mobile = mobileMedia.matches;
      setIsMobileView(mobile);
      portfolioSoundEngine.setSuppressed('mobile', mobile);
    };
    syncMobile();
    media.addEventListener('change', syncBgMotion);
    mobileMedia.addEventListener('change', syncMobile);
    window.addEventListener(BG_MOTION_EVENT, syncBgMotion);
    return () => {
      media.removeEventListener('change', syncBgMotion);
      mobileMedia.removeEventListener('change', syncMobile);
      window.removeEventListener(BG_MOTION_EVENT, syncBgMotion);
    };
  }, []);

  // Sync audio engine channels and persistence whenever hydrated prefs change.
  useEffect(() => {
    if (!hydrated) return;
    writeAudioPrefs(prefs);
    portfolioSoundEngine.setChannels({
      heartbeat: prefs.heartbeat,
      uiEffects: prefs.uiEffects,
    });
  }, [hydrated, prefs]);

  // If visitor had audio enabled from a previous session, unlock AudioContext on their first gesture.
  useEffect(() => {
    if (!hydrated || !anyActive) return;
    const resumeOnGesture = () => {
      portfolioSoundEngine.unlock();
      portfolioSoundEngine.notifyPointerActivity();
    };
    window.addEventListener('pointerdown', resumeOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', resumeOnGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', resumeOnGesture);
      window.removeEventListener('keydown', resumeOnGesture);
    };
  }, [hydrated, anyActive]);

  // Clear YouTube suppression when navigating away from a page with an active video embed.
  useEffect(() => {
    const hasIframe = Boolean(document.querySelector('.youtube-player iframe'));
    if (!hasIframe) {
      portfolioSoundEngine.setSuppressed('youtube', false);
    }
  }, [path]);

  // Global lifecycle suppression (tab hidden, window blur, reduced motion) + delegated hover/click audio.
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncMotion = () => {
      portfolioSoundEngine.setSuppressed('reduced-motion', reducedMotion.matches);
    };
    syncMotion();
    portfolioSoundEngine.setSuppressed('hidden', document.hidden);

    const onVisibility = () => {
      portfolioSoundEngine.setSuppressed('hidden', document.hidden);
    };
    const onBlur = () => {
      portfolioSoundEngine.setSuppressed('blur', true);
      if (document.activeElement instanceof HTMLIFrameElement) {
        portfolioSoundEngine.setSuppressed('youtube', true);
      }
    };
    const onFocus = () => {
      portfolioSoundEngine.setSuppressed('blur', false);
      if (!document.querySelector('.youtube-player iframe')) {
        portfolioSoundEngine.setSuppressed('youtube', false);
      }
    };

    const shell = rootRef.current?.closest('.public-shell') ?? document;
    const onPointerMove = () => {
      portfolioSoundEngine.notifyPointerActivity();
    };
    const onPointerOver = (event: Event) => {
      const pe = event as PointerEvent;
      if (pe.pointerType !== 'mouse') return;
      const target = pe.target instanceof Element ? pe.target.closest(INTERACTIVE_SELECTOR) : null;
      if (!target || target === lastHoveredElRef.current) return;
      lastHoveredElRef.current = target;
      portfolioSoundEngine.playHover();
    };
    const onPointerOut = (event: Event) => {
      const pe = event as PointerEvent;
      if (!lastHoveredElRef.current) return;
      const related = pe.relatedTarget instanceof Element ? pe.relatedTarget : null;
      if (!related || !lastHoveredElRef.current.contains(related)) {
        lastHoveredElRef.current = null;
      }
    };
    const onClick = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      if (target.closest('.youtube-facade')) {
        portfolioSoundEngine.setSuppressed('youtube', true);
      }
      const interactive = target.closest(INTERACTIVE_SELECTOR);
      if (interactive) {
        portfolioSoundEngine.playClick();
      }
    };

    reducedMotion.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    shell.addEventListener('pointermove', onPointerMove, { passive: true });
    shell.addEventListener('pointerover', onPointerOver);
    shell.addEventListener('pointerout', onPointerOut);
    shell.addEventListener('click', onClick);

    return () => {
      reducedMotion.removeEventListener('change', syncMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      shell.removeEventListener('pointermove', onPointerMove);
      shell.removeEventListener('pointerover', onPointerOver);
      shell.removeEventListener('pointerout', onPointerOut);
      shell.removeEventListener('click', onClick);
      portfolioSoundEngine.dispose();
    };
  }, []);

  // Dismiss micro-drawer on Escape or outside tap/click.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setDrawerOpen(false);
      if (rootRef.current?.contains(document.activeElement)) {
        suppressFocusOpenRef.current = true;
        triggerRef.current?.focus();
      }
    };
    const onOutsidePointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && !rootRef.current.contains(event.target)) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onOutsidePointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onOutsidePointerDown);
    };
  }, [drawerOpen]);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setDrawerOpen(false);
    }, 130);
  }, [cancelCloseTimer]);

  const toggleMaster = useCallback(() => {
    setPrefs((prev) => {
      const currentlyActive = prev.heartbeat || prev.uiEffects;
      if (currentlyActive) {
        if (prev.uiEffects) {
          portfolioSoundEngine.playToggle(false);
        }
        portfolioSoundEngine.setChannels({ heartbeat: false, uiEffects: false });
        return {
          heartbeat: false,
          uiEffects: false,
          lastActive: { heartbeat: prev.heartbeat, uiEffects: prev.uiEffects },
        };
      }
      const nextHeartbeat = prev.lastActive.heartbeat || (!prev.lastActive.heartbeat && !prev.lastActive.uiEffects);
      const nextUi = prev.lastActive.uiEffects || (!prev.lastActive.heartbeat && !prev.lastActive.uiEffects);
      portfolioSoundEngine.unlock();
      portfolioSoundEngine.setChannels({ heartbeat: nextHeartbeat, uiEffects: nextUi });
      if (nextUi) {
        portfolioSoundEngine.playToggle(true);
      }
      return {
        heartbeat: nextHeartbeat,
        uiEffects: nextUi,
        lastActive: { heartbeat: nextHeartbeat, uiEffects: nextUi },
      };
    });
  }, []);

  const toggleChannel = useCallback((channel: 'heartbeat' | 'uiEffects') => {
    setPrefs((prev) => {
      const nextValue = !prev[channel];
      const nextHeartbeat = channel === 'heartbeat' ? nextValue : prev.heartbeat;
      const nextUi = channel === 'uiEffects' ? nextValue : prev.uiEffects;
      if (nextValue) {
        portfolioSoundEngine.unlock();
        if (channel === 'heartbeat') {
          portfolioSoundEngine.setSuppressed('idle', false);
        }
      }
      portfolioSoundEngine.setChannels({ heartbeat: nextHeartbeat, uiEffects: nextUi });
      if (nextUi) {
        portfolioSoundEngine.playToggle(nextValue);
      }
      return {
        heartbeat: nextHeartbeat,
        uiEffects: nextUi,
        lastActive:
          nextHeartbeat || nextUi
            ? { heartbeat: nextHeartbeat, uiEffects: nextUi }
            : prev.lastActive,
      };
    });
  }, []);

  const toggleBgMotion = useCallback(() => {
    const nextPaused = !bgMotionPaused;
    setBgMotionPaused(nextPaused);
    writeBgMotionPaused(nextPaused);
    if (prefs.uiEffects) {
      portfolioSoundEngine.unlock();
      portfolioSoundEngine.playToggle(!nextPaused);
    }
  }, [bgMotionPaused, prefs.uiEffects]);

  const handleTriggerClick = () => {
    if (lastPointerTypeRef.current === 'touch') {
      setDrawerOpen((open) => !open);
      return;
    }
    toggleMaster();
  };

  const triggerLabel =
    visualState === 'pulse'
      ? 'Audio active (heartbeat and UI effects). Click to mute all.'
      : visualState === 'sfx-only'
        ? 'Audio active (UI effects only, heartbeat muted). Click to mute all.'
        : 'Audio muted. Click to enable portfolio sound.';

  return (
    <div
      ref={rootRef}
      className="sound-control"
      inert={inert}
      onPointerEnter={(event) => {
        if (event.pointerType === 'touch') return;
        cancelCloseTimer();
        setDrawerOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'touch') return;
        scheduleClose();
      }}
      onBlur={(event) => {
        const nextFocus = event.relatedTarget as Node | null;
        if (nextFocus && !rootRef.current?.contains(nextFocus)) {
          setDrawerOpen(false);
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="sound-toggle"
        data-audio-control="true"
        data-audio-toggle="true"
        data-audio-state={visualState}
        aria-label={triggerLabel}
        aria-pressed={anyActive}
        aria-expanded={drawerOpen}
        aria-controls="portfolio-sound-drawer"
        onPointerDown={(event) => {
          lastPointerTypeRef.current = event.pointerType;
        }}
        onFocus={(event) => {
          if (suppressFocusOpenRef.current) {
            suppressFocusOpenRef.current = false;
            return;
          }
          if (event.target.matches(':focus-visible')) {
            cancelCloseTimer();
            setDrawerOpen(true);
          }
        }}
        onClick={handleTriggerClick}
      >
        <svg width="40" height="16" viewBox="0 0 40 16" fill="none" aria-hidden="true">
          {/* Minimal fountain-pen speaker cone */}
          <path
            d="M3 5.8H6.4L10.8 2.4V13.6L6.4 10.2H3V5.8Z"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          {visualState === 'pulse' ? (
            /* Live 64 BPM ECG heartbeat trace */
            <path
              className="sound-ecg-wave"
              d="M14.5 8.5H19L21.5 2.5L24.2 13.5L26.8 5.8L29 8.5H37.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : visualState === 'sfx-only' ? (
            /* Crisp sound waves (UI effects active, heartbeat muted) */
            <>
              <path
                d="M15.5 5.4C17.2 6.8 17.2 9.2 15.5 10.6"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <path
                d="M19 3.4C21.8 5.8 21.8 10.2 19 12.6"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <path
                d="M25.5 8.5H36.5"
                stroke="currentColor"
                strokeWidth="1.15"
                strokeLinecap="round"
                strokeDasharray="2.5 2.5"
                opacity="0.55"
              />
            </>
          ) : (
            /* Muted: crisp cross + quiet flatline */
            <>
              <path
                d="M15.5 5.5L21 11M21 5.5L15.5 11"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <path
                d="M25.5 8.5H36.5"
                stroke="currentColor"
                strokeWidth="1.15"
                strokeLinecap="round"
                opacity="0.45"
              />
            </>
          )}
        </svg>
      </button>

      {drawerOpen && (
        <div className="sound-drawer-bridge">
          <div className="sound-drawer-stack">
            <div className="sound-drawer-lace" aria-hidden="true" />
            <div id="portfolio-sound-drawer" className="sound-drawer" role="group" aria-label="Sound and motion settings">
              <div className="sound-drawer-stitch" aria-hidden="true" />
              {!isMobileView && (
                <>
                  <button
                    type="button"
                    role="switch"
                    className="sound-drawer-switch"
                    data-audio-control="true"
                    aria-checked={prefs.heartbeat}
                    onClick={() => toggleChannel('heartbeat')}
                  >
                    <svg className="sound-pen-loop" viewBox="0 0 130 38" preserveAspectRatio="none" aria-hidden="true">
                      <path d="M12,24 C6,9 42,3 92,5 C122,7 127,22 108,31 C82,38 22,35 9,27 C4,23 11,11 32,7" />
                    </svg>
                    <span className="sound-drawer-label">Heartbeat</span>
                  </button>
                  <div className="sound-drawer-divider" aria-hidden="true" />
                </>
              )}
              <button
                type="button"
                role="switch"
                className="sound-drawer-switch"
                data-audio-control="true"
                aria-checked={prefs.uiEffects}
                onClick={() => toggleChannel('uiEffects')}
              >
                <svg className="sound-pen-loop" viewBox="0 0 130 38" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M12,24 C6,9 42,3 92,5 C122,7 127,22 108,31 C82,38 22,35 9,27 C4,23 11,11 32,7" />
                </svg>
                <span className="sound-drawer-label">UI Effects</span>
              </button>
              <div className="sound-drawer-divider" aria-hidden="true" />
              <button
                type="button"
                role="switch"
                className="sound-drawer-switch"
                data-audio-control="true"
                data-motion-toggle="true"
                aria-checked={!bgMotionPaused}
                onClick={toggleBgMotion}
              >
                <svg className="sound-pen-loop" viewBox="0 0 130 38" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M12,24 C6,9 42,3 92,5 C122,7 127,22 108,31 C82,38 22,35 9,27 C4,23 11,11 32,7" />
                </svg>
                <span className="sound-drawer-label">BG Motion</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
