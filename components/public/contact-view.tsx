"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Check, Copy, Plus } from "lucide-react";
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
      // Fallback: let the user copy from the visible pill link if clipboard is unavailable.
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
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "name" || field === "email" || field === "message") {
          setError(field, { type: "manual", message: issue.message });
        }
      }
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
      setSubmitError(`Please wait ${secs}s before sending another message.`);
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
          ? "Couldn't send right now. Please try again or email directly below."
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
        <section className={styles.intro} aria-labelledby={`${idPrefix}-page-title`}>
          <h1 id={`${idPrefix}-page-title`} className={styles.title}>
            Contact
          </h1>
          <p className={styles.lead}>
            Video editing &amp; production for music videos, films, brands, and creators.
          </p>

          {email && (
            <div className={styles.emailRow}>
              <a className={styles.emailPill} href={`mailto:${email}`}>
                {email}
              </a>
              <button
                type="button"
                className={styles.copyButton}
                onClick={handleCopyEmail}
              >
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copied ? "Copied" : "Copy"}</span>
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
                    <Plus size={16} />
                  </span>
                </summary>
                <p className={styles.faqAnswer}>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.card} aria-labelledby={formHeadingId}>
          {sentSummary ? (
            <div className={styles.sentState} role="status" aria-live="polite">
              <h2
                id={formHeadingId}
                ref={sentHeadingRef}
                tabIndex={-1}
                className={styles.sentHeading}
              >
                Message sent.
              </h2>
              <p className={styles.sentCopy}>
                Thanks, {sentSummary.name}. Your{" "}
                <strong>{sentSummary.projectType.toLowerCase()}</strong> note is in my inbox —
                I&apos;ll reply within 1–2 business days.
              </p>
              <button
                type="button"
                className={styles.resetButton}
                onClick={handleResetForm}
              >
                Send another message
              </button>
            </div>
          ) : (
            <>
              <div className={styles.cardHeader}>
                <h2 id={formHeadingId} className={styles.cardHeading}>
                  Project inquiry
                </h2>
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
                    {selectedService ? (
                      <button
                        type="button"
                        className={styles.clearButton}
                        onClick={() => setSelectedService(null)}
                      >
                        Clear
                      </button>
                    ) : (
                      <span className={styles.serviceOptional}>Optional</span>
                    )}
                  </div>
                  <div className={styles.chips}>
                    {CONTACT_SERVICES.map((service) => {
                      const pressed = selectedService === service.label;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          className={styles.chip}
                          aria-pressed={pressed}
                          onClick={() => toggleService(service.label)}
                        >
                          {pressed && <Check size={13} aria-hidden="true" />}
                          <span>{service.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label htmlFor={nameId}>Name</label>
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
                    {errors.name && (
                      <p id={nameErrorId} className={styles.fieldError}>
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={emailId}>Email</label>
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
                    {email && (
                      <a href={`mailto:${email}`}>{email}</a>
                    )}
                  </div>
                )}

                <div className={styles.cardFooter}>
                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={isSubmitting || cooldownSeconds > 0}
                    aria-busy={isSubmitting || undefined}
                  >
                    {isSubmitting
                      ? "Sending…"
                      : cooldownSeconds > 0
                        ? `Wait ${cooldownSeconds}s`
                        : "Send message"}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
