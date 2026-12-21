"use client";

import { useEffect, useRef } from 'react';
import styles from './heart-cursor.module.css';

const sprite = '/portfolio-assets/beating-heart-sprite.png';

export function HeartCursor() {
  const heart = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = heart.current;
    if (!cursor) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
    const root = document.documentElement;
    let frame: number | null = null;
    let x = 0;
    let y = 0;
    let loaded = false;
    const image = new Image();
    image.onload = () => { loaded = true; };
    image.src = sprite;

    const hide = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      root.classList.remove(styles.active);
    };
    const isNativeControl = (target: EventTarget | null) =>
      target instanceof HTMLIFrameElement ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement;

    const move = (event: PointerEvent) => {
      if (!loaded || motion.matches || !finePointer.matches || event.pointerType !== 'mouse' || isNativeControl(event.target)) {
        hide();
        return;
      }
      x = event.clientX;
      y = event.clientY;
      if (frame !== null) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        cursor.style.transform = `translate3d(${x - 10}px, ${y - 3}px, 0)`;
        if (!root.classList.contains(styles.active)) root.classList.add(styles.active);
      });
    };
    const leave = (event: PointerEvent) => {
      if (!event.relatedTarget || isNativeControl(event.relatedTarget)) hide();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerout', leave);
    document.addEventListener('pointercancel', hide);
    window.addEventListener('blur', hide);
    motion.addEventListener('change', hide);
    finePointer.addEventListener('change', hide);
    return () => {
      hide();
      image.onload = null;
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerout', leave);
      document.removeEventListener('pointercancel', hide);
      window.removeEventListener('blur', hide);
      motion.removeEventListener('change', hide);
      finePointer.removeEventListener('change', hide);
    };
  }, []);

  return <div ref={heart} className={styles.heart} data-heart-cursor aria-hidden="true" />;
}
