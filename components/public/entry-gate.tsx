/* Adapted from Uiverse.io — Notebook Button [Rustic] by AatreyuShau (https://uiverse.io/AatreyuShau/brown-baboon-8) */
"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import styles from "./entry-gate.module.css";

const ENTRY_STORAGE_KEY = "love-exposure:entered";
const emptySubscribe = () => () => {};

function hasEnteredSession(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.sessionStorage.getItem(ENTRY_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markEnteredSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(ENTRY_STORAGE_KEY, "1");
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

export function EntryGate() {
  const enteredOnLoad = useSyncExternalStore(
    emptySubscribe,
    hasEnteredSession,
    () => true,
  );
  const [dismissState, setDismissState] = useState<"idle" | "exiting" | "done">("idle");
  const dialogRef = useRef<HTMLDivElement>(null);

  const phase: "hidden" | "open" | "exiting" =
    enteredOnLoad || dismissState === "done"
      ? "hidden"
      : dismissState === "exiting"
        ? "exiting"
        : "open";

  const dismiss = useCallback(() => {
    markEnteredSession();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("love-exposure:entered"));
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDismissState("done");
      return;
    }
    setDismissState("exiting");
  }, []);

  useEffect(() => {
    if (phase !== "open") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [phase, dismiss]);

  useEffect(() => {
    if (dismissState !== "exiting") return;
    const timer = window.setTimeout(() => setDismissState("done"), 660);
    return () => window.clearTimeout(timer);
  }, [dismissState]);

  if (phase === "hidden") return null;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className={`${styles.curtain} ${phase === "exiting" ? styles.exiting : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Enter Love Exposure"
      data-entry-gate
    >
      <div className={styles.curtainBackdrop} aria-hidden="true" />

      <div className={styles.gateStack}>
        <div className={styles.backingSheet} aria-hidden="true" />
        <div className={styles.laceTrim} aria-hidden="true" />

        <div className={styles.sheet}>
          <div className={styles.stitchSeam} aria-hidden="true" />
          <p className={styles.title}>Love Exposure</p>
          <p className={styles.subtitle}>Film &amp; visual work — by Ashanti</p>

          <button
            type="button"
            className={styles.inkCircleButton}
            onClick={dismiss}
          >
            <span className={styles.buttonAura} aria-hidden="true" />
            <svg
              className={styles.curlyArrow}
              viewBox="0 0 256 256"
              aria-hidden="true"
            >
              <path d="M243.07324,157.43945c-1.2334-1.47949-23.18847-27.34619-60.46972-41.05859-1.67579-17.97412-8.25293-34.36328-18.93653-46.87158C149.41309,52.8208,128.78027,44,104,44,54.51074,44,22.10059,88.57715,20.74512,90.4751a3.99987,3.99987,0,0,0,6.50781,4.65234C27.5625,94.6958,58.68359,52,104,52c22.36816,0,40.89648,7.85107,53.584,22.70508,8.915,10.437,14.65625,23.9541,16.65528,38.894A133.54185,133.54185,0,0,0,136,108c-25.10742,0-46.09473,6.48486-60.69434,18.75391-12.65234,10.63379-19.91015,25.39355-19.91015,40.49463a43.61545,43.61545,0,0,0,12.69336,31.21923C76.98438,207.3208,89.40234,212,104,212c23.98047,0,44.37305-9.4668,58.97461-27.37744,12.74512-15.6333,20.05566-37.145,20.05566-59.01953,0-.1128-.001-.22559-.001-.33838,33.62988,13.48486,53.62207,36.96631,53.89746,37.2959a4.00015,4.00015,0,0,0,6.14648-5.1211ZM104,204c-27.89746,0-40.60449-19.05078-40.60449-36.75146C63.39551,142.56592,86.11621,116,136,116a124.37834,124.37834,0,0,1,38.97266,6.32617q.05712,1.63038.05761,3.27686C175.03027,177.07129,139.29785,204,104,204Z" />
            </svg>
            <svg
              className={styles.inkLoop}
              viewBox="0 0 210 60"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className={styles.loopBase}
                d="M18,36 C10,12 72,4 146,8 C196,11 204,34 176,47 C138,59 38,54 14,42 C6,37 16,18 46,12"
              />
              <path
                className={styles.loopDraw}
                d="M24,33 C14,10 78,3 150,7 C198,10 202,36 172,48 C134,58 34,53 16,40 C8,34 22,16 54,10"
              />
            </svg>
            <span>PRESS ME</span>
          </button>

          <p className={styles.footnote}>open the portfolio</p>
        </div>
      </div>
    </div>
  );
}
