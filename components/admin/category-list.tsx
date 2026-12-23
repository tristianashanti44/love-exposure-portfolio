"use client";
import { CmsCloseButton } from "./close-button";
import { LoadingIndicator } from "@/components/loading-indicator";

import { useCallback, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import type { CategoryFields } from "@/lib/portfolio/editor-fields";
import type { MediaChoice } from "./media-picker";
import { CategoryOrder } from "./category-order";
import { CategoryEditor } from "./category-editor";
import type { EditorResult } from "./editor-result";
import styles from "./admin.module.css";

export type CategoryListItem = {
  id: string;
  name: string;
  slug: string;
  status: "draft" | "published";
  displayOrder: number;
  projectCount: number;
  coverURL?: string | null;
  fields?: CategoryFields;
};

const emptyCategory: CategoryFields = { name: "", slug: "", description: "", projectUrl: "", thumbnail: "", rollover: "", background: "", status: "draft" };
type SaveCategory = (values: CategoryFields) => Promise<EditorResult<CategoryFields>>;
type EditCategory = (id: string, values: CategoryFields) => Promise<EditorResult<CategoryFields>>;
type RemoveCategory = (id: string, confirmation: string) => Promise<EditorResult<CategoryFields>>;

type CategoryListProps = {
  categories: CategoryListItem[];
  choices: MediaChoice[];
  create: SaveCategory;
  createOpen: boolean;
  editId: string | null;
  editInitial: CategoryFields | null;
  editChoices: MediaChoice[];
  edit?: EditCategory;
  reorder: (original: string[], ordered: string[]) => Promise<{ error?: string }>;
  setStatus: (id: string, status: "draft" | "published") => Promise<EditorResult<CategoryFields>>;
  remove: RemoveCategory;
};

export function CategoryList({ categories, choices, create, createOpen, editId, editInitial, editChoices, edit, reorder, setStatus, remove }: CategoryListProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "draft" | "published">("all");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryListItem | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [modalMode, setModalMode] = useState<{ type: "create" } | { type: "edit"; id: string } | null>(
    createOpen ? { type: "create" } : editId ? { type: "edit", id: editId } : null,
  );
  const [pending, start] = useTransition();
  const router = useRouter();
  const editorOpen = modalMode !== null;
  const isNew = modalMode?.type === "create";
  const activeEditId = modalMode?.type === "edit" ? modalMode.id : null;

  const openCreate = useCallback(() => {
    setEditorDirty(false);
    setModalMode({ type: "create" });
    if (window.location.search !== "?create=1") {
      window.history.replaceState(null, "", "/admin/categories?create=1");
    }
  }, []);

  const openEdit = useCallback((id: string) => {
    setEditorDirty(false);
    setModalMode({ type: "edit", id });
    const target = `?edit=${encodeURIComponent(id)}`;
    if (window.location.search !== target) {
      window.history.replaceState(null, "", `/admin/categories${target}`);
    }
  }, []);

  const closeEditor = useCallback(() => {
    setEditorDirty(false);
    setModalMode(null);
    if (window.location.pathname !== "/admin/categories" || window.location.search) {
      window.history.replaceState(null, "", "/admin/categories");
    }
  }, []);
  const requestEditorClose = useCallback((open: boolean) => {
    if (open) return;
    if (editorDirty) setDiscardOpen(true);
    else closeEditor();
  }, [closeEditor, editorDirty]);

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = categories.filter((item) => {
    const matchesText = !normalizedQuery || item.name.toLowerCase().includes(normalizedQuery) || item.slug.toLowerCase().includes(normalizedQuery);
    return matchesText && (filter === "all" || item.status === filter);
  });

  function run(itemId: string, action: () => Promise<EditorResult<CategoryFields>>, message: string) {
    setPendingId(itemId);
    start(async () => {
      try {
        const result = await action();
        if (result.error || result.errors) {
          toast.error(result.error ?? Object.values(result.errors ?? {}).join(" "));
          return;
        }
        toast.success(message);
        router.refresh();
      } catch {
        toast.error("Could not update category.");
      } finally {
        setPendingId(null);
      }
    });
  }

  function openDelete(item: CategoryListItem) {
    setDeleteTarget(item);
    setConfirmation("");
    setDeleteError("");
  }

  async function confirmDelete() {
    if (!deleteTarget || confirmation !== deleteTarget.name) return;
    setDeleteBusy(true);
    try {
      const result = await remove(deleteTarget.id, confirmation);
      if (result.error || result.errors) {
        const message = result.error ?? Object.values(result.errors ?? {}).join(" ");
        setDeleteError(message);
        toast.error(message);
        return;
      }
      setDeleteTarget(null);
      toast.success("Category deleted.");
      router.refresh();
    } catch {
      const message = "Could not remove the category. Try again.";
      setDeleteError(message);
      toast.error(message);
    } finally {
      setDeleteBusy(false);
    }
  }

  const activeEditItem = activeEditId ? categories.find((item) => item.id === activeEditId) : null;
  const editorInitial = isNew ? emptyCategory : (activeEditItem?.fields ?? editInitial);
  const editorSave = isNew
    ? create
    : activeEditId && edit
      ? (values: CategoryFields) => edit(activeEditId, values)
      : undefined;
  const editorChoices = isNew ? choices : editChoices;

  return <div className={styles.categoryPage}>
    <header className={`${styles.pageHeading} ${styles.categoryHeading}`}>
      <div><p className={styles.eyebrow}>Portfolio structure</p><h1>Categories</h1><p>Organize the work that appears in the public portfolio.</p></div>
      <div className={styles.categoryHeadingActions}>
        <CategoryOrder categories={categories} save={reorder} />
        <button type="button" className={styles.primaryButton} onClick={openCreate}>Add category</button>
      </div>
    </header>
    <div className={styles.categoryToolbar}>
      <label className={styles.categoryToolbarControl}>Search categories<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or slug" /></label>
      <label className={styles.categoryToolbarControl}>Status<select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}><option value="all">All statuses</option><option value="draft">Draft</option><option value="published">Published</option></select></label>
      {(normalizedQuery || filter !== "all") && <button type="button" className={styles.secondaryButton} onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}
    </div>
    {categories.length === 0 ? <div className={styles.categoryEmpty}><h2>No categories yet</h2><p>Add a category to start organizing projects.</p><button type="button" className={styles.primaryButton} onClick={openCreate}>Add category</button></div> : filtered.length === 0 ? <div className={styles.categoryEmpty}><h2>No categories match these filters</h2><p>Try another name, slug, or publication status.</p><button type="button" className={styles.secondaryButton} onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button></div> : <ul className={styles.categoryGrid}>
      {filtered.map((item) => {
        const itemPending = pending && pendingId === item.id;
        const countLabel = `${item.projectCount} ${item.projectCount === 1 ? "project" : "projects"}`;
        return <li key={item.id} className={styles.categoryCard}>
          <Link className={styles.categoryCardLink} href={`/admin/categories/${item.id}/projects`} aria-label={`Open ${item.name} projects`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- CMS covers can require a signed-in request. */}
            {item.coverURL ? <img className={styles.categoryCardMedia} src={item.coverURL} alt="" /> : <div className={styles.categoryCardPlaceholder}>No cover</div>}
            <div className={styles.categoryCardBody}><div className={styles.categoryCardTitle}><h2>{item.name}</h2><span className={item.status === "published" ? styles.publishedBadge : styles.draftBadge}>{item.status === "published" ? "Published" : "Draft"}</span></div><p className={styles.categorySlug}>/works/{item.slug}</p><p className={styles.categoryCount}>{countLabel}</p></div>
          </Link>
          <div className={styles.categoryCardActions}>
            <Link className={styles.ghostButton} href={`/admin/categories/${item.id}/projects`} aria-label={`View ${item.name}`} title="View projects"><Eye size={16} aria-hidden="true" />View</Link>
            <button type="button" className={styles.ghostButton} onClick={() => openEdit(item.id)} aria-label={`Edit ${item.name}`} title="Edit category"><Pencil size={16} aria-hidden="true" />Edit</button>
            <button type="button" className={styles.ghostButton} onClick={() => openDelete(item)} disabled={itemPending || deleteBusy} aria-label={`Delete ${item.name}`} title="Delete category"><Trash2 size={16} aria-hidden="true" />Delete</button>
          </div>
          <button type="button" className={`${styles.primaryButton} ${styles.categoryPublish}`} disabled={itemPending} onClick={() => run(item.id, () => setStatus(item.id, item.status === "draft" ? "published" : "draft"), item.status === "draft" ? "Category published." : "Category unpublished.")}>{itemPending ? <LoadingIndicator>Updating…</LoadingIndicator> : item.status === "draft" ? "Publish" : "Unpublish"}</button>
        </li>;
      })}
    </ul>}

    <Dialog open={editorOpen} onOpenChange={requestEditorClose}>
      <DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={isNew ? styles.categoryDrawer : styles.categoryModal} aria-describedby="category-editor-description"><CmsCloseButton label="Close category editor" />
        <DialogTitle>{isNew ? "Add category" : "Edit category"}</DialogTitle>
        <DialogDescription id="category-editor-description">Set the category details, media, and publication status.</DialogDescription>
        {editorInitial && editorSave ? <CategoryEditor initial={editorInitial} choices={editorChoices} save={editorSave} isNew={isNew} onCancel={() => requestEditorClose(false)} onSaved={() => { closeEditor(); router.refresh(); }} onDirtyChange={setEditorDirty} showHeading={false} /> : <p role="status">Loading category…</p>}
      </DialogContent></DialogPortal>
    </Dialog>
    <Dialog open={discardOpen} onOpenChange={setDiscardOpen}>
      <DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.confirmDialog} aria-describedby="category-discard-description"><CmsCloseButton label="Close discard confirmation" /><DialogTitle>Discard unsaved changes?</DialogTitle><DialogDescription id="category-discard-description">Your category edits will be lost.</DialogDescription><div className={styles.confirmActions}><button type="button" className={styles.secondaryButton} onClick={() => setDiscardOpen(false)}>Keep editing</button><button type="button" className={styles.destructiveButton} onClick={() => { setDiscardOpen(false); closeEditor(); }}>Discard changes</button></div></DialogContent></DialogPortal>
    </Dialog>
    <Dialog open={deleteTarget !== null} onOpenChange={(open) => { if (!deleteBusy && !open) { setDeleteTarget(null); setDeleteError(""); } }}>
      <DialogPortal><DialogOverlay className={styles.confirmOverlay} /><DialogContent className={styles.confirmDialog} aria-describedby="category-delete-description"><CmsCloseButton label="Close delete category dialog" disabled={deleteBusy} /><DialogTitle>Delete {deleteTarget?.name}?</DialogTitle><DialogDescription id="category-delete-description">{deleteTarget ? `${deleteTarget.name} and its ${deleteTarget.projectCount} associated ${deleteTarget.projectCount === 1 ? "project record" : "project records"} will be deleted. This cannot be undone.` : "The selected category will be deleted."}</DialogDescription><label className={styles.confirmInput}>Type <strong>{deleteTarget?.name}</strong> to confirm<input autoFocus value={confirmation} onChange={(event) => { setConfirmation(event.target.value); setDeleteError(""); }} /></label>{deleteError && <p className={styles.error} role="alert">{deleteError}</p>}<div className={styles.confirmActions}><button type="button" className={styles.secondaryButton} disabled={deleteBusy} onClick={() => setDeleteTarget(null)}>Cancel</button><button type="button" className={styles.destructiveButton} disabled={deleteBusy || confirmation !== deleteTarget?.name} onClick={() => void confirmDelete()}>{deleteBusy ? <LoadingIndicator>Deleting…</LoadingIndicator> : "Delete category"}</button></div></DialogContent></DialogPortal>
    </Dialog>
  </div>;
}
