"use client";
import { CmsCloseButton } from "./close-button";
import { LoadingIndicator } from "@/components/loading-indicator";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogDescription, DialogTitle, DialogContent, DialogOverlay, DialogPortal } from "@/components/ui/dialog";
import { uploadMedia, type MediaUploadActions } from "./upload-media";
import { mediaFileError } from "@/lib/portfolio/media";
import type { MediaChoice } from "./media-picker";
import styles from "./media.module.css";

export type MediaUpload = {
  id: string;
  choice?: MediaChoice | null;
  filename: string;
  alt: string;
  state: "uploading" | "ready" | "cleanup_pending" | "failed";
};
type Result = { error?: string };
export type MediaLibraryProps = MediaUploadActions & {
  choices: MediaChoice[];
  uploads: MediaUpload[];
  updateAlt: (id: string, alt: string) => Promise<Result>;
};

export function MediaLibrary({ choices, uploads, reserve, finish, remove, updateAlt }: MediaLibraryProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [operation, setOperation] = useState<"upload" | "remove" | "cleanup" | null>(null);
  const busy = operation !== null;
  const [message, setMessage] = useState("");
  const [cleanupId, setCleanupId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | "local" | "uploaded">("all");

  const normalizedQuery = query.trim().toLowerCase();
  const filteredChoices = choices.filter((item) => {
    const isLocal = item.value.startsWith("local:");
    const sourceMatches = source === "all" || (source === "local" && isLocal) || (source === "uploaded" && !isLocal);
    return sourceMatches && (!normalizedQuery || item.label.toLowerCase().includes(normalizedQuery));
  });
  const localChoices = filteredChoices.filter((item) => item.value.startsWith("local:"));
  const uploadedChoices = filteredChoices.filter((item) => item.value.startsWith("upload:"));
  const selectedRemoval = uploads.find((item) => item.id === removeId) ?? null;

  function chooseFile(next: File | null) {
    setFile(next);
    setMessage(next ? mediaFileError(next) ?? "" : "");
  }

  async function upload() {
    const issue = mediaFileError(file);
    if (issue || !file) {
      const errorText = issue ?? "Choose a file first.";
      setMessage(errorText);
      toast.error(errorText);
      return;
    }
    setOperation("upload");
    setMessage("Uploading…");
    const result = await uploadMedia(file, { reserve, finish, remove });
    setOperation(null);
    if (result.error) {
      if (result.cleanupId) setCleanupId(result.cleanupId);
      const errorText = "Upload failed. " + result.error;
      setMessage(errorText);
      toast.error(errorText);
      return;
    }
    setFile(null);
    if (inputRef.current) inputRef.current.value = "";
    setCleanupId(null);
    setMessage("Upload complete.");
    toast.success("Upload complete.");
    router.refresh();
  }

  async function confirmRemove() {
    if (!removeId) return;
    setOperation("remove");
    try {
      const result = await remove(removeId);
      if (result.error) {
        const errorText = "Could not remove this upload. It may be in use; try again.";
        setMessage(errorText);
        toast.error(errorText);
        return;
      }
      setRemoveId(null);
      setMessage("Upload removed.");
      toast.success("Upload removed.");
      router.refresh();
    } catch {
      const errorText = "Could not remove this upload. Please try again.";
      setMessage(errorText);
      toast.error(errorText);
    } finally {
      setOperation(null);
    }
  }

  async function retryCleanup() {
    if (!cleanupId) return;
    setOperation("cleanup");
    try {
      const result = await remove(cleanupId);
      if (result.error) {
        setMessage("Cleanup failed. Please retry.");
        toast.error("Cleanup failed. Please retry.");
      } else {
        setCleanupId(null);
        setMessage("Cleanup complete.");
        toast.success("Cleanup complete.");
        router.refresh();
      }
    } catch {
      setMessage("Cleanup failed. Please retry.");
      toast.error("Cleanup failed. Please retry.");
    } finally {
      setOperation(null);
    }
  }

  return <div className={styles.library}>
    <header className={styles.libraryHeading}>
      <div><p className={styles.eyebrow}>Portfolio assets</p><h1>Media Library</h1><p>Choose from the original portfolio files or upload a verified asset.</p></div>
    </header>
    <section className={styles.uploadPanel} aria-labelledby="upload-heading">
      <div className={styles.sectionHeading}><div><h2 id="upload-heading">Upload a file</h2><p>JPEG, PNG, WebP or GIF, up to 10 MiB.</p></div></div>
      <div className={`${styles.dropzone} ${dragActive ? styles.dropzoneActive : ""}`} onDragEnter={(event) => { event.preventDefault(); setDragActive(true); }} onDragOver={(event) => event.preventDefault()} onDragLeave={(event) => { if (event.currentTarget === event.target) setDragActive(false); }} onDrop={(event) => { event.preventDefault(); setDragActive(false); chooseFile(event.dataTransfer.files[0] ?? null); }}>
        <label htmlFor="media-upload" className={styles.browseButton}>Browse files</label>
        <input ref={inputRef} id="media-upload" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => chooseFile(event.target.files?.[0] ?? null)} />
        <p>or drop one file here</p>
        {file && <p className={styles.selectedFile}><strong>Selected:</strong> {file.name}</p>}
      </div>
      <div className={styles.uploadActions}><button type="button" className={styles.primaryButton} disabled={!file || busy} onClick={upload}>{operation === "upload" ? <LoadingIndicator>Uploading…</LoadingIndicator> : "Upload"}</button>{cleanupId && <button type="button" className={styles.secondaryButton} disabled={busy} onClick={retryCleanup}>{operation === "cleanup" ? <LoadingIndicator>Retrying cleanup…</LoadingIndicator> : "Retry cleanup"}</button>}</div>
      <p className={styles.status} role="status" aria-live="polite">{message}</p>
    </section>
    <section className={styles.assetSection} aria-labelledby="assets-heading">
      <div className={styles.sectionHeading}><div><h2 id="assets-heading">Asset inventory</h2><p>Ready uploaded files are available to category pickers.</p></div><div className={styles.assetFilters}><label>Search assets<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by filename" /></label><label>Source<select aria-label="Asset source" value={source} onChange={(event) => setSource(event.target.value as typeof source)}><option value="all">All assets</option><option value="local">Local</option><option value="uploaded">Uploaded</option></select></label></div></div>
      {filteredChoices.length === 0 ? <p className={styles.emptyState}>{choices.length === 0 ? "No assets are available yet." : "No assets match these filters."}</p> : <div className={styles.grid}>{localChoices.map((item) => <AssetCard key={item.value} item={item} source="Local" />)}{uploadedChoices.map((item) => <AssetCard key={item.value} item={item} source="Uploaded" />)}</div>}
    </section>
    <section className={styles.assetSection} aria-labelledby="uploads-heading"><div className={styles.sectionHeading}><div><h2 id="uploads-heading">Uploads</h2><p>Incomplete rows remain visible until cleanup succeeds.</p></div></div>{uploads.length === 0 ? <p className={styles.emptyState}>No uploads yet.</p> : <div className={styles.grid}>{uploads.map((item) => <UploadCard key={item.id} item={item} disabled={busy} remove={() => setRemoveId(item.id)} updateAlt={async (id, alt) => { const result = await updateAlt(id, alt); if (!result.error) router.refresh(); return result; }} />)}</div>}</section>
    <Dialog open={!!selectedRemoval} onOpenChange={(open) => { if (!busy && !open) setRemoveId(null); }}>
      <DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.confirmDialog} aria-describedby="remove-upload-description"><CmsCloseButton label="Close remove upload dialog" disabled={busy} /><DialogTitle>Remove this upload?</DialogTitle><DialogDescription id="remove-upload-description">{selectedRemoval ? `${selectedRemoval.filename} will be removed unless it is still referenced by portfolio content.` : "The selected upload will be removed."}</DialogDescription>{message.startsWith("Could not remove") && <p className={styles.error} role="alert">{message}</p>}<div className={styles.confirmActions}><button type="button" className={styles.secondaryButton} disabled={busy} onClick={() => setRemoveId(null)}>Cancel</button><button type="button" className={styles.destructiveButton} disabled={busy} onClick={confirmRemove}>{operation === "remove" ? <LoadingIndicator>Removing…</LoadingIndicator> : "Remove"}</button></div></DialogContent></DialogPortal>
    </Dialog>
  </div>;
}

function AssetCard({ item, source }: { item: MediaChoice; source: "Local" | "Uploaded" }) {
  // eslint-disable-next-line @next/next/no-img-element -- CMS previews can lack intrinsic dimensions.
  return <article className={styles.assetCard}><img src={item.media.url} alt={item.media.alt} /><div className={styles.assetMeta}><strong>{item.label}</strong><span>{source} · {item.media.kind === "gif" ? "Animated GIF" : "Still image"}</span></div></article>;
}

function UploadCard({ item, disabled, remove, updateAlt }: { item: MediaUpload; disabled: boolean; remove: () => void; updateAlt: MediaLibraryProps["updateAlt"] }) {
  const [alt, setAlt] = useState(item.alt);
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const stateLabel = item.state === "cleanup_pending" ? "Cleanup pending" : item.state === "failed" ? "Failed" : item.state === "ready" ? "Ready" : "Uploading";
  // eslint-disable-next-line @next/next/no-img-element -- Private previews require the browser session.
  return <article className={styles.assetCard}>{item.choice ? <img src={item.choice.media.url} alt={item.choice.media.alt} /> : <div className={styles.assetPlaceholder}>Preview unavailable</div>}<div className={styles.assetMeta}><strong>{item.filename}</strong><span>Status: {stateLabel}</span></div>{item.state === "ready" && <form className={styles.altForm} onSubmit={async (event) => { event.preventDefault(); setSaving(true); try { const result = await updateAlt(item.id, alt); if (result.error) { setStatus("Could not save. Try again."); toast.error(result.error); } else { setStatus("Alt text saved."); toast.success("Alt text saved."); } } catch { setStatus("Could not save. Try again."); toast.error("Could not save alt text. Try again."); } finally { setSaving(false); } }}><label>Alt text<input value={alt} onChange={(event) => setAlt(event.target.value)} /></label><button disabled={disabled || saving} type="submit">{saving ? <LoadingIndicator>Saving…</LoadingIndicator> : "Save alt text"}</button></form>}<button type="button" disabled={disabled || saving} onClick={remove}>{item.state === "cleanup_pending" || item.state === "failed" ? "Retry removal" : "Remove"}</button><p className={styles.status} role="status">{status}</p></article>;
}
