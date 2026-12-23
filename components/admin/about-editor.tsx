"use client";

import { useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";
import { AboutProfileView } from "@/components/public/about-profile";
import { aboutPortrait, type AboutProfile } from "@/lib/portfolio/about";
import { MediaPicker, type MediaChoice } from "./media-picker";
import styles from "./admin.module.css";

const fields = [
  ["name", "Display name", 120],
  ["roles", "Roles", 160],
  ["education", "Education", 160],
  ["email", "Contact email", 254],
] as const;

type Social = AboutProfile["socials"][number] & { id: number };

export function AboutEditor({ initial, initialPortraitId, choices, save }: {
  initial: AboutProfile;
  initialPortraitId: string | null;
  choices: MediaChoice[];
  save: (input: unknown) => Promise<{ error: string | null }>;
}) {
  const [profile, setProfile] = useState(initial);
  const [portraitId, setPortraitId] = useState(initialPortraitId);
  const [socials, setSocials] = useState<Social[]>(() => initial.socials.map((social, id) => ({ ...social, id })));
  const [nextId, setNextId] = useState(initial.socials.length);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTargetId, setDropTargetId] = useState<number | null>(null);
  const pendingFocusId = useRef<number | null>(null);
  const [preview, setPreview] = useState<"desktop" | "mobile" | null>(null);
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const previewProfile = { ...profile, socials: socials.filter(({ label, url }) => label.trim() && /^https?:\/\//i.test(url)) };
  const portraitValue = portraitId ? `upload:${portraitId}` : profile.portraitLocal ? `local:${profile.portraitLocal}` : "";

  function edit(key: keyof Omit<AboutProfile, "socials">, value: string) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function moveSocial(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= socials.length) return;
    const next = socials.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    setSocials(next);
  }

  function stopDraggingSocial() {
    setDraggingId(null);
    setDropTargetId(null);
  }

  function persist(publish: boolean) {
    setMessage(null);
    start(async () => {
      try {
        const result = await save({ profile: { ...profile, socials }, portraitId, publish });
        const text = result.error ?? (publish ? "About page published." : "Draft saved.");
        setMessage({ error: Boolean(result.error), text });
        if (result.error) toast.error(text);
        else toast.success(text);
      } catch {
        const text = "The About page could not be saved. Try again.";
        setMessage({ error: true, text });
        toast.error(text);
      }
    });
  }

  return (
    <section className={styles.editor}>
      <h1>About</h1>
      <form className={styles.aboutForm} onSubmit={(event) => {
        event.preventDefault();
        persist((event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish");
      }}>
        <fieldset disabled={pending}>
          <legend>Profile</legend>
          {fields.map(([key, label, maxLength]) => (
            <label key={key}>{label}<input type={key === "email" ? "email" : "text"} maxLength={maxLength} value={profile[key]} onChange={(event) => edit(key, event.target.value)} /></label>
          ))}
          <label>Short bio<textarea rows={5} maxLength={2000} value={profile.bio} onChange={(event) => edit("bio", event.target.value)} /></label>
        </fieldset>
        <fieldset disabled={pending}>
          <legend>Portrait</legend>
          <MediaPicker choices={choices} kind="still" value={portraitValue} label="Portrait image" onChange={(value) => {
            setPortraitId(value.startsWith("upload:") ? value.slice(7) : null);
            edit("portraitLocal", value.startsWith("local:") ? value.slice(6) : "");
          }} />
          {portraitValue && <button type="button" className={styles.secondaryButton} onClick={() => {
            setPortraitId(null);
            edit("portraitLocal", "");
          }}>Remove portrait</button>}
          <label>Portrait alt text<input maxLength={250} value={profile.portraitAlt} onChange={(event) => edit("portraitAlt", event.target.value)} /></label>
        </fieldset>
        <fieldset disabled={pending}>
          <legend>Social links</legend>
          <div className={styles.aboutSocialHeader}>
            <p>Drag handles or use the arrow buttons to set the display order.</p>
            <span className={styles.aboutSocialCount} aria-live="polite">{socials.length} / 12</span>
          </div>
          {socials.length > 0 ? (
            <ol role="list" className={styles.aboutSocialList}>
              {socials.map((social, index) => (
                <li
                  key={social.id}
                  role="group"
                  aria-label={`Link ${index + 1}`}
                  data-social-id={social.id}
                  data-dragging={draggingId === social.id}
                  data-drop-target={dropTargetId === social.id && draggingId !== social.id}
                  className={styles.aboutSocialRow}
                >
                  <button
                    type="button"
                    className={styles.aboutSocialHandle}
                    aria-label={`Drag link ${index + 1} to reorder`}
                    title="Drag to reorder"
                    tabIndex={-1}
                    disabled={pending || socials.length < 2}
                    onPointerDown={(event) => {
                      if (!event.isPrimary || event.button !== 0) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setDraggingId(social.id);
                      setDropTargetId(social.id);
                    }}
                    onPointerMove={(event) => {
                      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-social-id]");
                      setDropTargetId(target ? Number(target.dataset.socialId) : null);
                    }}
                    onPointerUp={(event) => {
                      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-social-id]");
                      const targetId = target ? Number(target.dataset.socialId) : null;
                      if (targetId !== null) {
                        moveSocial(index, socials.findIndex((item) => item.id === targetId));
                      }
                      stopDraggingSocial();
                    }}
                    onLostPointerCapture={stopDraggingSocial}
                  >
                    <GripVertical size={16} aria-hidden="true" />
                  </button>
                  <div className={styles.aboutSocialFields}>
                    <label>
                      Label
                      <input
                        ref={(el) => {
                          if (el && pendingFocusId.current === social.id) {
                            el.focus();
                            pendingFocusId.current = null;
                          }
                        }}
                        required
                        maxLength={60}
                        placeholder="e.g. instagram"
                        value={social.label}
                        onChange={(event) => setSocials(socials.map((item) => item.id === social.id ? { ...item, label: event.target.value } : item))}
                      />
                    </label>
                    <label>
                      URL
                      <input
                        type="url"
                        required
                        maxLength={500}
                        placeholder="https://..."
                        value={social.url}
                        onChange={(event) => setSocials(socials.map((item) => item.id === social.id ? { ...item, url: event.target.value } : item))}
                      />
                    </label>
                  </div>
                  <div className={styles.aboutSocialActions}>
                    <button
                      type="button"
                      className={styles.aboutSocialIcon}
                      disabled={index === 0}
                      aria-label="Move up"
                      title="Move up"
                      onClick={() => moveSocial(index, index - 1)}
                    >
                      <ArrowUp size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={styles.aboutSocialIcon}
                      disabled={index === socials.length - 1}
                      aria-label="Move down"
                      title="Move down"
                      onClick={() => moveSocial(index, index + 1)}
                    >
                      <ArrowDown size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={`${styles.aboutSocialIcon} ${styles.aboutSocialDelete}`}
                      aria-label="Remove link"
                      title="Remove link"
                      onClick={() => setSocials(socials.filter(({ id }) => id !== social.id))}
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className={styles.aboutSocialEmpty}>No social links yet. Add your first link below.</div>
          )}
          <button
            className={styles.aboutAddSocial}
            type="button"
            disabled={socials.length >= 12}
            onClick={() => {
              const id = nextId;
              pendingFocusId.current = id;
              setSocials([...socials, { id, label: "", url: "" }]);
              setNextId(id + 1);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            Add social link
          </button>
        </fieldset>
        <div className={styles.aboutActions}>
          <button type="button" className={styles.secondaryButton} aria-pressed={preview === "desktop"} onClick={() => setPreview(preview === "desktop" ? null : "desktop")}>Desktop preview</button>
          <button type="button" className={styles.secondaryButton} aria-pressed={preview === "mobile"} onClick={() => setPreview(preview === "mobile" ? null : "mobile")}>Mobile preview</button>
          <button type="submit" className={styles.secondaryButton} disabled={pending}>Save draft</button>
          <button type="submit" className={styles.primaryButton} disabled={pending} value="publish">Publish</button>
        </div>
        {pending && <p role="status"><LoadingIndicator>Saving…</LoadingIndicator></p>}
        {message && <p role={message.error ? "alert" : "status"}>{message.text}</p>}
      </form>
      {preview && <div className={styles.aboutPreviewScroll}>
        <section className={styles.aboutPreview} aria-label={`${preview} preview`} data-size={preview}>
          <AboutProfileView profile={previewProfile} portrait={aboutPortrait(profile, portraitId, true)} />
        </section>
      </div>}
    </section>
  );
}
