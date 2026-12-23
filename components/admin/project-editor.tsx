"use client";
import { LoadingIndicator } from "@/components/loading-indicator";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { projectFields, type ProjectFields } from "@/lib/portfolio/project-fields";
import { parseYouTubeUrl } from "@/lib/portfolio/youtube";
import { YouTubePlayer } from "@/components/portfolio/youtube-player";
import type { EditorResult } from "./editor-result";
import { useDirtyNavigation } from "./dirty-navigation";
import styles from "./admin.module.css";

type ProjectEditorProps = {
  initial: ProjectFields;
  save: (values: ProjectFields) => Promise<EditorResult<ProjectFields>>;
  isNew: boolean;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onSaved?: () => void;
  showHeading?: boolean;
};

export function ProjectEditor({ initial, save, isNew, onCancel, onDirtyChange, onSaved, showHeading = true }: ProjectEditorProps) {
  const [saving, setSaving] = useState(false);
  const { control, register, handleSubmit, getValues, setError, reset, formState: { errors, isDirty, isSubmitting, isReady } } = useForm<ProjectFields>({ defaultValues: initial });
  const navigationPrompt = useDirtyNavigation(isDirty, () => {
    const values = getValues();
    return () => reset(values, { keepDefaultValues: true, keepErrors: true });
  });
  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);
  const youtubeUrl = useWatch({ control, name: "youtubeUrl" });
  const youtube = parseYouTubeUrl(youtubeUrl ?? "");
  const busy = saving || isSubmitting;

  const persist = async (values: ProjectFields) => {
    setSaving(true);
    try {
      const result = await save(values);
      if (result.error || result.errors) {
        if (result.error) toast.error(result.error);
        Object.entries(result.errors ?? {}).forEach(([key, message]) => setError(key as keyof ProjectFields, { message }));
        return;
      }
      reset(values);
      toast.success("Project saved.");
      onSaved?.();
    } catch {
      toast.error("Could not save. Your changes are still here.");
    } finally {
      setSaving(false);
    }
  };

  const submit = handleSubmit(async (values) => {
    const parsed = projectFields.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof ProjectFields;
        if (key) setError(key, { message: issue.message });
      });
      return;
    }
    await persist(parsed.data);
  });

  return <>
    {navigationPrompt}
    <div className={styles.projectEditor}>
      {showHeading && <h1>{isNew ? "New project" : "Edit project"}</h1>}
      <form className={styles.projectEditorForm} onSubmit={submit} noValidate>
        <fieldset><legend>Project information</legend>
          <label>Title<input placeholder="e.g. Music Video Title" {...register("title")} /></label>
          {errors.title && <p role="alert">{errors.title.message}</p>}
          <label>Year (optional)<input type="number" min="1000" max="9999" inputMode="numeric" placeholder="e.g. 2024" {...register("year")} /></label>
          {errors.year && <p role="alert">{errors.year.message}</p>}
        </fieldset>
        <fieldset><legend>YouTube video</legend>
          <label>YouTube URL<input placeholder="Paste the YouTube video URL here" {...register("youtubeUrl")} /></label>
          {errors.youtubeUrl && <p role="alert">{errors.youtubeUrl.message}</p>}
          {youtube ? <><div className={styles.adminPlayer}><YouTubePlayer showLoading videoId={youtube.videoId} title={`${getValues("title") || "Project"} preview`} /></div><a className={styles.externalLink} href={youtube.url} target="_blank" rel="noreferrer">Watch on YouTube</a></> : <p className={styles.fieldHint}>Use a YouTube watch, short-link, embed, or Shorts URL.</p>}
        </fieldset>
        <fieldset><legend>Description and contribution</legend>
          <label>Description (optional)<textarea placeholder="Write a short description of this project." {...register("description")} /></label>
          {errors.description && <p role="alert">{errors.description.message}</p>}
          <label>Contribution / Role (optional)<input placeholder="e.g. Video editing, cinematography, production." {...register("contribution")} /></label>
          {errors.contribution && <p role="alert">{errors.contribution.message}</p>}
        </fieldset>
        <fieldset><legend>Credits and ordering</legend>
          <label>Credits (optional)<textarea {...register("credits")} /></label>
          {errors.credits && <p role="alert">{errors.credits.message}</p>}
          <label>Display order<input type="number" min="0" step="1" inputMode="numeric" {...register("displayOrder")} /></label>
          {errors.displayOrder && <p role="alert">{errors.displayOrder.message}</p>}
        </fieldset>
        <fieldset><legend>Publication</legend>
          <label htmlFor="project-status">Status</label>
          <select id="project-status" {...register("status")}><option value="draft">Draft</option><option value="published">Published</option></select>
          {errors.status && <p role="alert">{errors.status.message}</p>}
        </fieldset>
        <div className={styles.editorActions}>{onCancel && <button type="button" className={styles.secondaryButton} onClick={onCancel} disabled={busy}>Cancel</button>}<button className={styles.primaryButton} disabled={!isReady || busy} type="submit">{busy ? <LoadingIndicator>Saving…</LoadingIndicator> : "Save project"}</button></div>
      </form>
    </div>
  </>;
}
