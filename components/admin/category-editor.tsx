"use client";
import { CmsCloseButton } from "./close-button";
import { LoadingIndicator } from "@/components/loading-indicator";

import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { categoryFields, type CategoryFields } from "@/lib/portfolio/editor-fields";
import { suggestCategorySlug } from "@/lib/portfolio/validation";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { MediaPicker, type MediaChoice } from "./media-picker";
import type { EditorResult } from "./editor-result";
import { useDirtyNavigation } from "./dirty-navigation";
import styles from "./admin.module.css";

type CategoryEditorProps = {
  initial: CategoryFields;
  choices: MediaChoice[];
  save: (values: CategoryFields) => Promise<EditorResult<CategoryFields>>;
  isNew: boolean;
  onCancel?: () => void;
  onSaved?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  showHeading?: boolean;
};

export function CategoryEditor({ initial, choices, save, isNew, onCancel, onSaved, onDirtyChange, showHeading = true }: CategoryEditorProps) {
  const router = useRouter();
  const manualSlug = useRef(!isNew);
  const [slugChange, setSlugChange] = useState<CategoryFields | null>(null);
  const [saving, setSaving] = useState(false);
  const { register, control, setValue, handleSubmit, getValues, setError, reset, formState: { errors, isDirty, isSubmitting, isReady } } = useForm<CategoryFields>({ defaultValues: initial });
  const navigationPrompt = useDirtyNavigation(isDirty, () => {
    const values = getValues();
    return () => reset(values, { keepDefaultValues: true, keepErrors: true });
  });

  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const persist = async (values: CategoryFields) => {
    setSaving(true);
    try {
      const result = await save(values);
      if (result.error || result.errors) {
        if (result.error) toast.error(result.error);
        Object.entries(result.errors ?? {}).forEach(([key, message]) => setError(key as keyof CategoryFields, { message }));
        return;
      }
      reset(values);
      toast.success("Category saved.");
      if (onSaved) onSaved();
      if (result.href && !onSaved) router.push(result.href);
    } catch {
      toast.error("Could not save. Your changes are still here.");
    } finally {
      setSaving(false);
    }
  };

  const submit = handleSubmit(async (values) => {
    const parsed = categoryFields.safeParse(values);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof CategoryFields;
        if (key) setError(key, { message: issue.message });
      });
      return;
    }
    if (!isNew && initial.status === "published" && initial.slug !== parsed.data.slug) {
      setSlugChange(parsed.data);
      return;
    }
    await persist(parsed.data);
  });

  const slug = useWatch({ control, name: "slug" });
  const busy = isSubmitting || saving;
  const name = register("name");
  const slugField = register("slug");

  return <>
    {navigationPrompt}
    <div className={styles.categoryEditor}>
      {showHeading && <h1>{isNew ? "New category" : "Edit category"}</h1>}
      <form className={styles.categoryEditorForm} onSubmit={submit} noValidate>
        <fieldset>
          <legend>Details</legend>
          <label>Name<input placeholder="e.g. Music Videos" {...name} onChange={(event) => { name.onChange(event); if (!manualSlug.current) setValue("slug", suggestCategorySlug(event.target.value), { shouldDirty: true }); }} /></label>
          {errors.name && <p role="alert">{errors.name.message}</p>}
          <label>Slug<input placeholder="e.g. music-videos" {...slugField} onChange={(event) => { manualSlug.current = true; slugField.onChange(event); }} /></label>
          {errors.slug && <p role="alert">{errors.slug.message}</p>}
          <p className={styles.fieldHint}>Public path: <code>/works/{slug || "your-slug"}</code></p>
          {initial.status === "published" && <p className={styles.fieldHint}>Changing a published slug retires its current public URL.</p>}
          <label>Description<textarea placeholder="Add a short description about this category (optional)." {...register("description")} /></label>
          {errors.description && <p role="alert">{errors.description.message}</p>}
          <input type="hidden" {...register("projectUrl")} />
        </fieldset>
        <fieldset>
          <legend>Media</legend>
          <Controller control={control} name="thumbnail" render={({ field }) => <MediaPicker choices={choices} kind="still" label="Category thumbnail" value={field.value} onChange={field.onChange} />} />
          {errors.thumbnail && <p role="alert">{errors.thumbnail.message}</p>}
          <Controller control={control} name="rollover" render={({ field }) => <MediaPicker choices={choices} kind="gif" label="Hover media (optional)" value={field.value} onChange={field.onChange} />} />
          {errors.rollover && <p role="alert">{errors.rollover.message}</p>}
          <Controller control={control} name="background" render={({ field }) => <MediaPicker choices={choices} kind="gif" label="Page background (optional)" value={field.value} onChange={field.onChange} />} />
          {errors.background && <p role="alert">{errors.background.message}</p>}
          <p className={styles.fieldHint}>Hover media appears on pointer hover; touch and reduced-motion views keep the still cover.</p>
        </fieldset>
        <fieldset>
          <legend>Publication</legend>
          <label htmlFor="category-status">Status</label>
          <select id="category-status" {...register("status")}><option value="draft">Draft</option><option value="published">Published</option></select>
          {errors.status && <p role="alert">{errors.status.message}</p>}
        </fieldset>
        <div className={styles.editorActions}>
          {onCancel && <button type="button" className={styles.secondaryButton} onClick={onCancel} disabled={busy}>Cancel</button>}
          <button className={styles.primaryButton} disabled={!isReady || busy} type="submit">{busy ? <LoadingIndicator>Saving…</LoadingIndicator> : "Save category"}</button>
        </div>
      </form>
    </div>
    <Dialog open={slugChange !== null} onOpenChange={(open) => { if (!open && !busy) setSlugChange(null); }}>
      <DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.confirmDialog} aria-describedby="category-slug-warning"><CmsCloseButton label="Close URL confirmation" disabled={busy} />
        <DialogTitle>Change the public URL?</DialogTitle>
        <DialogDescription id="category-slug-warning">Changing this published category slug retires its current public path and project links.</DialogDescription>
        <div className={styles.confirmActions}><button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => setSlugChange(null)}>Keep current URL</button><button type="button" className={styles.primaryButton} disabled={busy || !slugChange} onClick={() => { const values = slugChange; setSlugChange(null); if (values) void persist(values); }}>Change URL</button></div>
      </DialogContent></DialogPortal>
    </Dialog>
  </>;
}
