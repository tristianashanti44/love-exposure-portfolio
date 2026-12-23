"use client";

import { useEffect, useState } from "react";
import styles from "./about.module.css";

export function AboutEmailSlip({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={styles.emailRow}>
      <div className={styles.emailSlipWrap}>
        <a className={styles.emailSlip} href={`mailto:${email}`}>
          <span>{email}</span>
        </a>
        <span className={styles.emailLacePeek} aria-hidden="true" />
      </div>
      <button type="button" className={styles.copyButton} onClick={handleCopy}>
        {copied ? "copied ✓" : "copy"}
      </button>
      <span className={styles.srOnly} role="status" aria-live="polite">
        {copied ? "Email address copied to clipboard." : ""}
      </span>
    </div>
  );
}
