"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import {
  CONTACT_FAQS,
  CONTACT_SERVICES,
  DEFAULT_PROJECT_TYPE,
  contactSubmissionSchema,
  messagePlaceholderFor,
  sendContactInquiry,
  type ContactFormValues,
  type ContactServiceLabel,
} from "@/lib/portfolio/contact";
import styles from "./contact.module.css";

const COOLDOWN_MS = 30_000;
const COOLDOWN_STORAGE_KEY = "love-exposure:contact-last-sent";

function readRemainingCooldownMs(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.sessionStorage.getItem(COOLDOWN_STORAGE_KEY);
    const lastSent = raw ? Number(raw) : 0;
    if (!Number.isFinite(lastSent) || lastSent <= 0) return 0;
    return Math.max(0, COOLDOWN_MS - (Date.now() - lastSent));
  } catch {
    return 0;
  }
}

function recordCooldownNow() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

export function ContactView({ email }: { email: string }) {
  const idPrefix = useId();

  const [selectedService, setSelectedService] = useState<ContactServiceLabel | null>(null);
  const [copied, setCopied] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sentSummary, setSentSummary] = useState<{ name: string; projectType: string } | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const sentHeadingRef = useRef<HTMLHeadingElement>(null);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      message: "",
      website: "",
    },
  });

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const remaining = Math.ceil(readRemainingCooldownMs() / 1000);
      setCooldownSeconds(remaining);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  useEffect(() => {
    if (sentSummary) {
      sentHeadingRef.current?.focus();
    }
  }, [sentSummary]);

  async function handleCopyEmail() {
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function toggleService(label: ContactServiceLabel) {
    setSelectedService((current) => (current === label ? null : label));
  }

  const onSubmit = handleSubmit(async (rawValues) => {
    setSubmitError(null);

    const parsed = contactSubmissionSchema.safeParse({
      ...rawValues,
      projectType: selectedService ?? "",
    });

    if (!parsed.success) {
      let firstInvalid: "name" | "email" | "message" | null = null;
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "name" || field === "email" || field === "message") {
          if (!firstInvalid) firstInvalid = field;
          setError(field, { type: "manual", message: issue.message });
        }
      }
      if (firstInvalid) setFocus(firstInvalid);
      return;
    }

    // Silent honeypot trap for basic bots: acknowledge without consuming EmailJS quota.
    if (parsed.data.website.trim().length > 0) {
      setSentSummary({
        name: parsed.data.name,
        projectType: parsed.data.projectType || DEFAULT_PROJECT_TYPE,
      });
      return;
    }

    const remainingMs = readRemainingCooldownMs();
    if (remainingMs > 0) {
      const secs = Math.ceil(remainingMs / 1000);
      setCooldownSeconds(secs);
      setSubmitError(`Please wait ${secs}s before sending another note.`);
      return;
    }

    try {
      await sendContactInquiry(parsed.data);
      recordCooldownNow();
      setCooldownSeconds(Math.ceil(COOLDOWN_MS / 1000));
      setSentSummary({
        name: parsed.data.name,
        projectType: parsed.data.projectType || DEFAULT_PROJECT_TYPE,
      });
    } catch {
      setSubmitError(
        email
          ? "Couldn't send right now. Please try again or email directly:"
          : "Couldn't send right now. Please try again in a moment.",
      );
    }
  });

  function handleResetForm() {
    setSentSummary(null);
    setSubmitError(null);
    setSelectedService(null);
    reset({ name: "", email: "", message: "", website: "" });
  }

  const pageTitleId = `${idPrefix}-page-title`;
  const nameId = `${idPrefix}-name`;
  const emailId = `${idPrefix}-email`;
  const messageId = `${idPrefix}-message`;
  const nameErrorId = `${idPrefix}-name-error`;
  const emailErrorId = `${idPrefix}-email-error`;
  const messageErrorId = `${idPrefix}-message-error`;
  const formHeadingId = `${idPrefix}-form-heading`;
  const serviceLabelId = `${idPrefix}-service-label`;

  return (
    <div className={styles.page}>
      <div className={styles.split}>
        <section className={styles.intro} aria-labelledby={pageTitleId}>
          <h1 id={pageTitleId} className={styles.title}>
            Contact
          </h1>
          <svg
            className={styles.titleUnderline}
            viewBox="0 0 180 14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M3 9 C42 4, 118 11, 175 5"
              stroke="rgba(251,243,230,0.82)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>

          <p className={styles.lead}>
            Editing &amp; production for music videos, films, and brands.
          </p>

          {email && (
            <div className={styles.emailRow}>
              <div className={styles.emailSlipWrap}>
                <a className={styles.emailSlip} href={`mailto:${email}`}>
                  <span>{email}</span>
                </a>
                <span className={styles.emailLacePeek} aria-hidden="true" />
              </div>
              <button
                type="button"
                className={styles.copyButton}
                onClick={handleCopyEmail}
              >
                {copied ? "copied ✓" : "copy"}
              </button>
              <span className={styles.srOnly} role="status" aria-live="polite">
                {copied ? "Email address copied to clipboard." : ""}
              </span>
            </div>
          )}

          <div className={styles.faq} aria-label="Before you write">
            {CONTACT_FAQS.map((item) => (
              <details
                key={item.question}
                className={styles.faqItem}
                open={item.defaultOpen || undefined}
              >
                <summary className={styles.faqSummary}>
                  <span>{item.question}</span>
                  <span className={styles.faqMarker} aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className={styles.faqAnswer}>{item.answer}</p>
              </details>
            ))}
          </div>

          <div className={styles.pointerNote} aria-hidden="true">
            <span>write here</span>
            <svg className={styles.pointerArrow} width="72" height="24" viewBox="0 0 72 24" fill="none">
              <path
                d="M3 16 C24 20, 44 13, 66 7 M57 3 C61 5, 65 6, 68 7 C64 11, 60 14, 58 19"
                stroke="rgba(251,243,230,0.85)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </section>

        <div className={styles.sheetStack}>
          <div className={styles.backingSheet} aria-hidden="true" />
          <div className={styles.laceTrim} data-lace-trim aria-hidden="true" />

          <section className={styles.sheet} aria-labelledby={formHeadingId}>
            <div className={styles.stitchSeam} aria-hidden="true" />

            {sentSummary ? (
              <div className={styles.sentState} role="status" aria-live="polite">
                <h2
                  id={formHeadingId}
                  ref={sentHeadingRef}
                  tabIndex={-1}
                  className={styles.sentSeal}
                >
                  sent ✓
                </h2>
                <p className={styles.sentCopy}>
                  Thanks, {sentSummary.name} — your{" "}
                  <strong>{sentSummary.projectType.toLowerCase()}</strong> note is in my inbox.
                  I&apos;ll reply in 1–2 days.
                </p>
                <button
                  type="button"
                  className={styles.resetButton}
                  onClick={handleResetForm}
                >
                  write another note →
                </button>
              </div>
            ) : (
              <>
                <div className={styles.sheetHeader}>
                  <h2 id={formHeadingId} className={styles.sheetHeading}>
                    Project inquiry
                  </h2>
                  <span className={styles.sheetReplyNote}>1–2 days</span>
                </div>

                <form onSubmit={onSubmit} noValidate aria-labelledby={formHeadingId}>
                  <div className={styles.honeypot} aria-hidden="true">
                    <label htmlFor={`${idPrefix}-website`}>Website</label>
                    <input
                      id={`${idPrefix}-website`}
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      {...register("website")}
                    />
                  </div>

                  <div className={styles.serviceGroup} role="group" aria-labelledby={serviceLabelId}>
                    <div className={styles.serviceHeader}>
                      <span id={serviceLabelId} className={styles.serviceLegend}>
                        What are we making?
                      </span>
                      {selectedService && (
                        <button
                          type="button"
                          className={styles.clearButton}
                          onClick={() => setSelectedService(null)}
                        >
                          clear
                        </button>
                      )}
                    </div>
                    <div className={styles.inkOptions}>
                      {CONTACT_SERVICES.map((service) => {
                        const pressed = selectedService === service.label;
                        return (
                          <button
                            key={service.id}
                            type="button"
                            className={styles.inkOption}
                            aria-pressed={pressed}
                            onClick={() => toggleService(service.label)}
                          >
                            <span>{service.label}</span>
                            <svg
                              className={styles.penLoop}
                              viewBox="0 0 120 40"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                            >
                              <path d="M12,24 C6,9 48,2 86,5 C115,8 119,25 103,33 C82,41 24,38 9,29 C3,25 9,13 30,9" />
                            </svg>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={styles.fieldRow}>
                    <div className={styles.field}>
                      <label htmlFor={nameId}>Name</label>
                      <div className={styles.penLine}>
                        <input
                          id={nameId}
                          type="text"
                          autoComplete="name"
                          enterKeyHint="next"
                          placeholder="Your name"
                          required
                          maxLength={100}
                          aria-required="true"
                          aria-invalid={errors.name ? "true" : "false"}
                          aria-describedby={errors.name ? nameErrorId : undefined}
                          {...register("name", {
                            validate: (value) => {
                              const result = contactSubmissionSchema.shape.name.safeParse(value);
                              return result.success || result.error.issues[0]?.message || "Invalid name.";
                            },
                          })}
                        />
                      </div>
                      {errors.name && (
                        <p id={nameErrorId} className={styles.fieldError}>
                          {errors.name.message}
                        </p>
                      )}
                    </div>

                    <div className={styles.field}>
                      <label htmlFor={emailId}>Email</label>
                      <div className={styles.penLine}>
                        <input
                          id={emailId}
                          type="email"
                          autoComplete="email"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          enterKeyHint="next"
                          placeholder="you@example.com"
                          required
                          maxLength={254}
                          aria-required="true"
                          aria-invalid={errors.email ? "true" : "false"}
                          aria-describedby={errors.email ? emailErrorId : undefined}
                          {...register("email", {
                            validate: (value) => {
                              const result = contactSubmissionSchema.shape.email.safeParse(value);
                              return result.success || result.error.issues[0]?.message || "Invalid email.";
                            },
                          })}
                        />
                      </div>
                      {errors.email && (
                        <p id={emailErrorId} className={styles.fieldError}>
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={messageId}>Message</label>
                    <textarea
                      id={messageId}
                      placeholder={messagePlaceholderFor(selectedService)}
                      required
                      maxLength={3000}
                      aria-required="true"
                      aria-invalid={errors.message ? "true" : "false"}
                      aria-describedby={errors.message ? messageErrorId : undefined}
                      {...register("message", {
                        validate: (value) => {
                          const result = contactSubmissionSchema.shape.message.safeParse(value);
                          return result.success || result.error.issues[0]?.message || "Invalid message.";
                        },
                      })}
                    />
                    {errors.message && (
                      <p id={messageErrorId} className={styles.fieldError}>
                        {errors.message.message}
                      </p>
                    )}
                  </div>

                  {submitError && (
                    <div className={styles.alertBox} role="alert">
                      {submitError}{" "}
                      {email && <a href={`mailto:${email}`}>{email}</a>}
                    </div>
                  )}

                  <div className={styles.sheetFooter}>
                    <button
                      type="submit"
                      className={styles.submitButton}
                      disabled={isSubmitting || cooldownSeconds > 0}
                      aria-busy={isSubmitting || undefined}
                    >
                      <span>
                        {isSubmitting
                          ? "Sending…"
                          : cooldownSeconds > 0
                            ? `Wait ${cooldownSeconds}s`
                            : "Send note"}
                      </span>
                      <svg viewBox="0 0 160 52" preserveAspectRatio="none" aria-hidden="true">
                        <path d="M8,14 C12,5 62,3 128,6 C152,7 156,22 151,38 C147,48 92,49 26,46 C6,45 4,29 8,14 Z" />
                      </svg>
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
