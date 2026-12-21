"use client";
import { CmsCloseButton } from "./close-button";
import { LoadingIndicator } from "@/components/loading-indicator";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import type { ProjectFields } from "@/lib/portfolio/project-fields";
import { ProjectDetails } from "@/components/public/project-details";
import type { EditorResult } from "./editor-result";
import { ProjectEditor } from "./project-editor";
import styles from "./admin.module.css";

export type ProjectListItem = {
  id: string;
  title: string;
  youtubeUrl: string;
  youtubeVideoId: string;
  description: string;
  contribution: string;
  year: number | null;
  credits: string;
  displayOrder: number;
  status: "draft" | "published";
};

type SaveProject = (values: ProjectFields) => Promise<EditorResult<ProjectFields>>;

type ProjectListProps = {
  category: { id: string; name: string; slug: string };
  projects: ProjectListItem[];
  createOpen: boolean;
  editId: string | null;
  editInitial: ProjectFields | null;
  create: SaveProject;
  edit?: SaveProject;
  remove: (projectId: string) => Promise<EditorResult<ProjectFields>>;
  nextOrder: number;
};

export function ProjectList({ category, projects, createOpen, editId, editInitial, create, edit, remove, nextOrder }: ProjectListProps) {
  const [preview, setPreview] = useState<ProjectListItem | null>(null);
  const previewTrigger = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "draft" | "published">("all");
  const [deleteTarget, setDeleteTarget] = useState<ProjectListItem | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [editorDirty, setEditorDirty] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const router = useRouter();
  const editorOpen = createOpen || Boolean(editId);
  const isNew = createOpen;
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = projects.filter((project) => (!normalizedQuery || project.title.toLowerCase().includes(normalizedQuery)) && (filter === "all" || project.status === filter));
  const editorInitial = isNew ? { title: "", youtubeUrl: "", description: "", contribution: "", year: "", credits: "", displayOrder: String(nextOrder), status: "draft" as const } : editInitial;
  const editorSave = isNew ? create : edit;

  const closeEditor = useCallback(() => {
    setEditorDirty(false);
    router.replace(`/admin/categories/${category.id}/projects`, { scroll: false });
  }, [category.id, router]);
  const requestEditorClose = useCallback((open: boolean) => {
    if (open) return;
    if (editorDirty) setDiscardOpen(true);
    else closeEditor();
  }, [closeEditor, editorDirty]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      const result = await remove(deleteTarget.id);
      if (result.error || result.errors) {
        setDeleteError(result.error ?? Object.values(result.errors ?? {}).join(" "));
        return;
      }
      setDeleteTarget(null);
      toast.success("Project deleted.");
      router.refresh();
    } catch {
      setDeleteError("Could not delete the project. Try again.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return <div className={styles.projectPage}>
    <header className={`${styles.pageHeading} ${styles.categoryHeading}`}>
      <div><Link className={styles.backLink} href="/admin/categories"><ArrowLeft size={16} aria-hidden="true" />Back to Categories</Link><p className={styles.eyebrow}>Category projects</p><h1>{category.name}</h1><p>{projects.length} {projects.length === 1 ? "project" : "projects"}, including drafts.</p></div>
      <Link className={styles.primaryButton} href={`/admin/categories/${category.id}/projects?create=1`}><Plus size={17} aria-hidden="true" />Add project</Link>
    </header>
    <div className={styles.categoryToolbar}>
      <label className={styles.categoryToolbarControl}>Search projects<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by title" /></label>
      <label className={styles.categoryToolbarControl}>Status<select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}><option value="all">All statuses</option><option value="draft">Draft</option><option value="published">Published</option></select></label>
      {(normalizedQuery || filter !== "all") && <button type="button" className={styles.secondaryButton} onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}
    </div>
    {projects.length === 0 ? <div className={styles.categoryEmpty}><h2>No projects yet</h2><p>Add a YouTube project to this category.</p><Link className={styles.primaryButton} href={`/admin/categories/${category.id}/projects?create=1`}>Add project</Link></div> : filtered.length === 0 ? <div className={styles.categoryEmpty}><h2>No projects match these filters</h2><p>Try another title or publication status.</p><button type="button" className={styles.secondaryButton} onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button></div> : <ul className={styles.projectGrid}>
      {filtered.map((project) => <li key={project.id} className={styles.projectCard}>
        {/* eslint-disable-next-line @next/next/no-img-element -- YouTube serves the preset thumbnail directly. */}
        <img className={styles.projectThumbnail} src={`https://img.youtube.com/vi/${project.youtubeVideoId}/hqdefault.jpg`} alt="" />
        <div className={styles.projectCardBody}><div className={styles.categoryCardTitle}><h2>{project.title}</h2><span className={project.status === "published" ? styles.publishedBadge : styles.draftBadge}>{project.status === "published" ? "Published" : "Draft"}</span></div>{project.year && <p className={styles.categorySlug}>{project.year}</p>}<p className={styles.categorySlug}>Order {project.displayOrder}</p></div>
        <div className={styles.projectCardActions}><button type="button" className={styles.ghostButton} aria-haspopup="dialog" onClick={event => { previewTrigger.current = event.currentTarget; setPreview(project); }} aria-label={`Preview ${project.title}`}><Eye size={16} aria-hidden="true" />Preview</button><Link className={styles.ghostButton} href={`/admin/categories/${category.id}/projects?edit=${project.id}`} aria-label={`Edit ${project.title}`}><Pencil size={16} aria-hidden="true" />Edit</Link><button type="button" className={styles.ghostButton} onClick={() => { setDeleteTarget(project); setDeleteError(""); }} aria-label={`Delete ${project.title}`}><Trash2 size={16} aria-hidden="true" />Delete</button></div>
      </li>)}
    </ul>}

    <Dialog open={preview !== null} onOpenChange={open => { if (!open) setPreview(null); }}>
      <DialogPortal>
        <DialogOverlay className={styles.confirmOverlay} />
        <DialogContent className={`public-shell ${styles.previewDialog}`} aria-describedby={undefined} onCloseAutoFocus={event => {
          event.preventDefault();
          previewTrigger.current?.focus();
        }}>
          <DialogTitle className="sr-only">Preview {preview?.title}</DialogTitle>
          <div className={styles.previewBody}>
            <CmsCloseButton label="Close preview" />
            {preview && <ProjectDetails project={{ ...preview, year: preview.year ?? undefined }} categoryName={category.name} />}
          </div>
        </DialogContent>
      </DialogPortal>
    </Dialog>

    <Dialog open={editorOpen} onOpenChange={requestEditorClose}><DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.categoryDrawer} aria-describedby="project-editor-description"><CmsCloseButton label="Close project editor" /><DialogTitle>{isNew ? "Add project" : "Edit project"}</DialogTitle><DialogDescription id="project-editor-description">Save the project video, details, ordering, and publication status.</DialogDescription>{editorInitial && editorSave ? <ProjectEditor initial={editorInitial} save={editorSave} isNew={isNew} onCancel={() => requestEditorClose(false)} onDirtyChange={setEditorDirty} onSaved={() => { closeEditor(); router.refresh(); }} showHeading={false} /> : <p role="status">Loading project…</p>}</DialogContent></DialogPortal></Dialog>
    <Dialog open={discardOpen} onOpenChange={setDiscardOpen}><DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.confirmDialog} aria-describedby="project-discard-description"><CmsCloseButton label="Close discard confirmation" /><DialogTitle>Discard unsaved changes?</DialogTitle><DialogDescription id="project-discard-description">Your project edits will be lost.</DialogDescription><div className={styles.confirmActions}><button type="button" className={styles.secondaryButton} onClick={() => setDiscardOpen(false)}>Keep editing</button><button type="button" className={styles.destructiveButton} onClick={() => { setDiscardOpen(false); closeEditor(); }}>Discard changes</button></div></DialogContent></DialogPortal></Dialog>
    <Dialog open={deleteTarget !== null} onOpenChange={(open) => { if (!deleteBusy && !open) setDeleteTarget(null); }}><DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.confirmDialog} aria-describedby="project-delete-description"><CmsCloseButton label="Close delete project dialog" disabled={deleteBusy} /><DialogTitle>Delete {deleteTarget?.title}?</DialogTitle><DialogDescription id="project-delete-description">This project will be removed from {category.name}. The category and its other projects will remain.</DialogDescription>{deleteError && <p className={styles.error} role="alert">{deleteError}</p>}<div className={styles.confirmActions}><button type="button" className={styles.secondaryButton} disabled={deleteBusy} onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className={styles.destructiveButton} disabled={deleteBusy} onClick={() => void confirmDelete()}>{deleteBusy ? <LoadingIndicator>Deleting…</LoadingIndicator> : "Delete project"}</button></div></DialogContent></DialogPortal></Dialog>
  </div>;
}
