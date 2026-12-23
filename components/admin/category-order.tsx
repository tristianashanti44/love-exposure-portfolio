"use client";

import { CmsCloseButton } from "./close-button";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, GripVertical } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LoadingIndicator } from "@/components/loading-indicator";
import { Dialog, DialogContent, DialogDescription, DialogOverlay, DialogPortal, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { CategoryListItem } from "./category-list";
import styles from "./admin.module.css";

export function CategoryOrder({ categories, save }: {
  categories: CategoryListItem[];
  save: (original: string[], ordered: string[]) => Promise<{ error?: string }>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [original, setOriginal] = useState<CategoryListItem[]>([]);
  const [order, setOrder] = useState<CategoryListItem[]>([]);
  const [dropTarget, setDropTarget] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const scrollTimer = useRef<number | undefined>(undefined);
  const changed = order.some((category, index) => category.id !== original[index]?.id);

  useEffect(() => () => window.clearInterval(scrollTimer.current), []);

  function stopDragging() {
    window.clearInterval(scrollTimer.current);
    setDropTarget(undefined);
  }

  function changeOpen(next: boolean) {
    if (saving) return;
    if (next) {
      setOriginal(categories);
      setOrder(categories);
      setError("");
    }
    stopDragging();
    setOpen(next);
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= order.length) return;
    const next = order.slice();
    next.splice(to, 0, ...next.splice(from, 1));
    setOrder(next);
  }

  async function saveOrder() {
    setSaving(true);
    setError("");
    try {
      const result = await save(original.map(item => item.id), order.map(item => item.id));
      router.refresh();
      if (result.error) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      setOpen(false);
      toast.success("Category order saved.");
    } catch {
      const message = "Could not save the category order. Try again.";
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return <Dialog open={open} onOpenChange={changeOpen}>
    <DialogTrigger asChild>
      <button type="button" className={styles.secondaryButton} disabled={categories.length < 2}>Arrange order</button>
    </DialogTrigger>
    <DialogPortal>
      <DialogOverlay className={styles.confirmOverlay} />
      <DialogContent className={`${styles.categoryModal} ${styles.categoryOrderModal}`}>
        <CmsCloseButton label="Close category ordering" disabled={saving} />
        <DialogTitle>Arrange categories</DialogTitle>
        <DialogDescription>Drag the handles or use the arrow buttons to change the order. Published categories appear in this order on the portfolio.</DialogDescription>
        <ol role="list" className={styles.categoryOrderList}>
          {order.map((item, index) => <li key={item.id} data-order-category={item.id} data-drop-target={dropTarget === item.id} className={styles.categoryOrderItem}>
            <div className={styles.categoryOrderLabel}>
              <span>{index + 1}. {item.name}</span>
              <button
                type="button"
                className={`${styles.iconButton} ${styles.categoryDragHandle}`}
                aria-label={`Drag ${item.name}`}
                tabIndex={-1}
                disabled={saving}
                onPointerDown={event => {
                  if (event.isPrimary && event.button === 0) {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    setDropTarget(item.id);
                  }
                }}
                onPointerMove={event => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  const { clientX, clientY } = event;
                  const list = event.currentTarget.closest("ol")!;
                  const { left, right, top, bottom } = list.getBoundingClientRect();
                  const inside = clientX >= left && clientX < right && clientY >= top && clientY < bottom;
                  const updateTarget = () => {
                    const target = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("[data-order-category]");
                    setDropTarget(target?.dataset.orderCategory);
                  };
                  window.clearInterval(scrollTimer.current);
                  updateTarget();
                  const direction = clientX < left + 32 ? -1 : clientX > right - 32 ? 1 : 0;
                  if (inside && direction) {
                    scrollTimer.current = window.setInterval(() => {
                      list.scrollLeft += direction * 12;
                      updateTarget();
                    }, 16);
                  }
                }}
                onPointerUp={event => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-order-category]");
                  move(index, order.findIndex(category => category.id === target?.dataset.orderCategory));
                  stopDragging();
                }}
                onLostPointerCapture={stopDragging}
              ><GripVertical size={18} aria-hidden="true" /></button>
            </div>
            <div className={styles.categoryOrderControls}>
              <button type="button" className={styles.iconButton} disabled={saving || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${item.name} earlier`}><ArrowLeft size={16} aria-hidden="true" /></button>
              <button type="button" className={styles.iconButton} disabled={saving || index === order.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move ${item.name} later`}><ArrowRight size={16} aria-hidden="true" /></button>
            </div>
          </li>)}
        </ol>
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.confirmActions}>
          <button type="button" className={styles.secondaryButton} disabled={saving} onClick={() => changeOpen(false)}>Cancel</button>
          <button type="button" className={styles.primaryButton} disabled={saving || !changed} onClick={saveOrder}>{saving ? <LoadingIndicator>Saving…</LoadingIndicator> : "Save order"}</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </Dialog>;
}
