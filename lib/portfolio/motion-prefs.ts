export const BG_MOTION_STORAGE_KEY = "love-exposure:bg-motion:v1";
export const BG_MOTION_EVENT = "love-exposure:bg-motion-change";

/**
 * Returns `true` if user explicitly paused background GIF motion, `false` if
 * explicitly enabled, or `null` if no manual preference has been stored yet.
 */
export function readBgMotionPaused(): boolean | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BG_MOTION_STORAGE_KEY);
    if (raw === "paused") return true;
    if (raw === "playing") return false;
    return null;
  } catch {
    return null;
  }
}

export function writeBgMotionPaused(paused: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BG_MOTION_STORAGE_KEY, paused ? "paused" : "playing");
  } catch {
    // Ignore storage restrictions in private browsing contexts.
  }
  window.dispatchEvent(new CustomEvent<{ paused: boolean }>(BG_MOTION_EVENT, { detail: { paused } }));
}

export function resolveBgMotionPaused(): boolean {
  if (typeof window === "undefined") return true;
  const saved = readBgMotionPaused();
  if (saved !== null) return saved;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
