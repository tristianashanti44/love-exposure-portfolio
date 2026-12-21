"use client";
import { CmsCloseButton } from "./close-button";
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogOverlay, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import styles from './admin.module.css';

type HistoryNavigation = EventTarget & { currentEntry?: { index: number } };
type HistoryNavigateEvent = Event & { navigationType: string; destination: { index: number; sameDocument: boolean } };

export function useDirtyNavigation(dirty: boolean, captureForm: () => () => void) {
  const [backOffset, setBackOffset] = useState<number | null>(null);
  const allowTraversal = useRef(false);
  const restoreForm = useRef<(() => void) | null>(null);
  const capture = useEffectEvent(captureForm);
  useEffect(() => {
    if (!dirty) return;
    const before = (e: BeforeUnloadEvent) => {
      if (allowTraversal.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    const click = (e: MouseEvent) => { const link = (e.target as Element).closest('a[href]') as HTMLAnchorElement | null; if (link && link.target !== '_blank' && link.href !== location.href && !window.confirm('Discard unsaved changes?')) { e.preventDefault(); e.stopPropagation(); } };
    const navigation = (window as Window & { navigation?: HistoryNavigation }).navigation;
    const originalIndex = navigation?.currentEntry?.index;
    let restoreOffset = 0;
    const navigate = (event: Event) => {
      const { navigationType, destination } = event as HistoryNavigateEvent;
      if (navigationType !== 'traverse' || !destination.sameDocument || !event.cancelable || restoreOffset || allowTraversal.current) return;
      const offset = originalIndex !== undefined && destination.index >= 0 ? destination.index - originalIndex : -1;
      if (!offset) return;
      event.preventDefault();
      restoreForm.current = capture();
      setBackOffset(offset);
    };
    const pop = (event: PopStateEvent) => {
      if (restoreOffset) {
        event.stopImmediatePropagation();
        setBackOffset(-restoreOffset);
        restoreOffset = 0;
        return;
      }
      if (allowTraversal.current) {
        allowTraversal.current = false;
        return;
      }
      const currentIndex = navigation?.currentEntry?.index;
      const indexOffset = originalIndex !== undefined && currentIndex !== undefined && originalIndex >= 0 && currentIndex >= 0
        ? originalIndex - currentIndex
        : 0;
      const offset = indexOffset || 1;
      event.stopImmediatePropagation();
      restoreForm.current = capture();
      restoreOffset = offset;
      history.go(offset);
    };
    navigation?.addEventListener('navigate', navigate);
    window.addEventListener('beforeunload', before); document.addEventListener('click', click, true); window.addEventListener('popstate', pop, true);
    return () => {
      navigation?.removeEventListener('navigate', navigate);
      window.removeEventListener('beforeunload', before);
      document.removeEventListener('click', click, true);
      window.removeEventListener('popstate', pop, true);
    };
  }, [dirty]);

  const keepEditing = () => {
    restoreForm.current?.();
    restoreForm.current = null;
    setBackOffset(null);
  };

  return <Dialog open={dirty && backOffset !== null} onOpenChange={(open) => { if (!open) keepEditing(); }}>
    <DialogPortal>
      <DialogOverlay className={styles.unsavedOverlay} />
      <DialogContent className={styles.unsavedDialog} aria-describedby={undefined}>
        <CmsCloseButton label="Close discard confirmation" />
        <DialogTitle>Discard unsaved changes?</DialogTitle>
        <div>
          <button type="button" onClick={keepEditing}>Keep editing</button>
          <button type="button" onClick={() => {
            if (backOffset === null) return;
            allowTraversal.current = true;
            restoreForm.current = null;
            history.go(backOffset);
            setBackOffset(null);
          }}>Discard changes</button>
        </div>
      </DialogContent>
    </DialogPortal>
  </Dialog>;
}
