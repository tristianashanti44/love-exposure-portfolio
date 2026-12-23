"use client";

import { CmsCloseButton } from "./close-button";
import { ArrowLeft } from "lucide-react";
import { useDeferredValue, useRef, useState } from "react";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { finishMedia, removeMedia, reserveMedia } from "@/lib/admin/media-actions";
import { mediaFileError } from "@/lib/portfolio/media";
import type { MediaView } from "@/lib/portfolio/types";
import { uploadMedia } from "./upload-media";
import adminStyles from "./admin.module.css";
import styles from "./media.module.css";

export type MediaChoice = { value: string; label: string; media: MediaView };

export function MediaPicker({ choices, kind, value, onChange, label }: {
  choices: MediaChoice[];
  kind: "still" | "gif";
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [playing, setPlaying] = useState<string>();
  const [added, setAdded] = useState<MediaChoice[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const deferredQuery = useDeferredValue(query.trim().toLowerCase());
  const assets = [...added.filter(asset => !choices.some(choice => choice.value === asset.value)), ...choices];
  const selected = assets.find(asset => asset.value === value);
  const replacement = assets.find(asset => asset.value === pending);
  const results = assets.filter(asset =>
    asset.media.kind === kind &&
    (source === "all" || asset.value.startsWith(source + ":")) &&
    (asset.label.toLowerCase().includes(deferredQuery) ||
      (asset.value.startsWith("local:") && asset.media.url.split("/").at(-1)?.toLowerCase().includes(deferredQuery)))
  );

  function select(next: string) {
    setPlaying(undefined);
    setOpen(false);
    if (value && next !== value) setPending(next);
    else onChange(next);
  }

  async function upload(file: File) {
    const issue = mediaFileError(file) ?? ((file.type === "image/gif") !== (kind === "gif")
      ? kind === "gif" ? "Choose a GIF for hover media." : "Choose a JPEG, PNG or WebP thumbnail."
      : null);
    if (issue) {
      setError(issue);
      toast.error(issue);
      return;
    }
    setBusy(true);
    setError("");
    const result = await uploadMedia(file, { reserve: reserveMedia, finish: finishMedia, remove: removeMedia });
    setBusy(false);
    if (!result.id) {
      const errorText = "Upload failed. " + result.error + (result.cleanupId ? " Retry cleanup in the Media Library." : "");
      setError(errorText);
      toast.error(errorText);
      return;
    }
    const asset = {
      value: "upload:" + result.id,
      label: file.name,
      media: { url: "/admin/media/file/" + kind + "/" + result.id, kind, alt: "" },
    };
    setAdded(previous => [asset, ...previous]);
    toast.success("Media uploaded.");
    select(asset.value);
  }

  function preview(asset: MediaChoice) {
    const url = asset.media.kind === "gif" && playing !== asset.value
      ? "/admin/media/preview?asset=" + encodeURIComponent(asset.value)
      : asset.media.url;
    // eslint-disable-next-line @next/next/no-img-element -- Private previews require the browser session.
    return <img className={styles.pickerImage} src={url} alt="" loading="lazy" decoding="async" />;
  }

  return <div className={styles.picker}>
    <p className={styles.pickerLabel}>{label}</p>
    {selected && <div className={styles.pickerSelection}>
      {preview(selected)}
      <span>{selected.label}</span>
    </div>}
    {value && !selected && <p role="status">The selected media is unavailable.</p>}
    <div className={styles.pickerActions}>
      <Dialog open={open} onOpenChange={next => {
        if (busy) return;
        if (next) { setQuery(""); setSource("all"); setError(""); }
        setPlaying(undefined);
        setOpen(next);
      }}>
        <DialogTrigger asChild><button type="button" aria-label={`Choose ${label.toLowerCase()}`}>{value ? "Change media" : "Select media"}</button></DialogTrigger>
        <DialogPortal>
          <DialogOverlay className={styles.pickerOverlay} />
          <DialogContent className={styles.pickerDrawer} onOpenAutoFocus={event => {
            if (window.matchMedia("(pointer: coarse)").matches) return;
            event.preventDefault();
            search.current?.focus();
          }}>
            <header className={styles.pickerHeader}>
              <div className={styles.pickerActions}>
                <button type="button" disabled={busy} onClick={() => { setPlaying(undefined); setOpen(false); }}><ArrowLeft size={16} aria-hidden="true" />Back to form</button>
              </div>
              <CmsCloseButton label="Close media picker" disabled={busy} />
              <DialogTitle>{label}</DialogTitle>
              <DialogDescription>{kind === "gif" ? "Choose or upload a GIF." : "Choose or upload a thumbnail."}</DialogDescription>
              <div className={styles.pickerFilters}>
                <input ref={search} type="search" aria-label="Search media" placeholder="Search by filename" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} />
                <select aria-label="Media source" value={source} onChange={event => setSource(event.target.value)}>
                  <option value="all">All sources</option><option value="local">Library assets</option><option value="upload">Uploads</option>
                </select>
                <input hidden ref={input} type="file" accept={kind === "gif" ? "image/gif" : "image/jpeg,image/png,image/webp"} onChange={event => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file && !busy) void upload(file);
                }} />
                <button type="button" className={styles.primaryButton} disabled={busy} onClick={() => input.current?.click()}>{busy ? <LoadingIndicator>Uploading…</LoadingIndicator> : "Upload new media"}</button>
              </div>
              {error && <p className={styles.error} role="alert">{error}</p>}
            </header>
            <div className={styles.pickerResults} aria-busy={busy}>
              {results.length === 0 ? <p>No media matches your search and filters.</p> : <ul className={styles.pickerGrid}>
                {results.map(asset => <li key={asset.value}>
                  <button type="button" className={styles.pickerTile} disabled={busy} aria-pressed={asset.value === value} onClick={() => select(asset.value)}>
                    {preview(asset)}<span>{asset.label}</span>
                  </button>
                  {kind === "gif" && <button type="button" className={styles.pickerPlay} disabled={busy} aria-label={`${playing === asset.value ? "Stop preview of" : "Preview"} ${asset.label}`} onClick={() => setPlaying(playing === asset.value ? undefined : asset.value)}>{playing === asset.value ? "Stop preview" : "Preview GIF"}</button>}
                </li>)}
              </ul>}
            </div>
          </DialogContent>
        </DialogPortal>
      </Dialog>
      {value && <button type="button" onClick={() => setPending("")}>Clear selection</button>}
    </div>
    <Dialog open={pending !== null} onOpenChange={next => { if (!next) setPending(null); }}>
      <DialogPortal>
        <DialogOverlay className={adminStyles.confirmOverlay} />
        <DialogContent className={adminStyles.confirmDialog}>
          <CmsCloseButton label="Keep current media" />
          <DialogTitle>{replacement ? "Replace selected media?" : "Clear selected media?"}</DialogTitle>
          <DialogDescription>{replacement ? `Use ${replacement.label} for ${label.toLowerCase()}?` : `Clear ${label.toLowerCase()}?`}</DialogDescription>
          <div className={adminStyles.confirmActions}>
            <button type="button" className={adminStyles.secondaryButton} onClick={() => setPending(null)}>Keep current</button>
            <button type="button" className={adminStyles.primaryButton} onClick={() => { if (pending !== null) onChange(pending); setPending(null); }}>Confirm</button>
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  </div>;
}
