"use client";

import { useEffect, useRef } from 'react';
import styles from './heart-cursor.module.css';

const sprite = '/portfolio-assets/beating-heart-sprite.png';
const OVERRIDE_STYLE_ATTR = 'data-heart-cursor-override';
const ACTIVE_ATTR = 'data-heart-active';

function buildOverrideCss(activeClass: string) {
  const root = `html.${activeClass}.${activeClass}[${ACTIVE_ATTR}="1"]`;
  return [
    `${root},`,
    `${root} body,`,
    `${root} *,`,
    `${root} *::before,`,
    `${root} *::after,`,
    `${root} a,`,
    `${root} a:hover,`,
    `${root} button,`,
    `${root} button:hover,`,
    `${root} [role="button"],`,
    `${root} summary,`,
    `${root} label {`,
    `  cursor: none !important;`,
    `}`,
  ].join('\n');
}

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
    let isActive = false;
    let syncingOverride = false;
    const image = new Image();
    image.onload = () => { loaded = true; };
    image.src = sprite;

    // Late-mounted stylesheet at the very end of <html> so our cursor:none!important beats
    // browser cursor extensions that inject <style> tags into <head> or <body>.
    const overrideStyle = document.createElement('style');
    overrideStyle.setAttribute(OVERRIDE_STYLE_ATTR, '1');
    overrideStyle.textContent = buildOverrideCss(styles.active);

    const ensureOverrideLast = () => {
      if (!isActive || syncingOverride) return;
      syncingOverride = true;
      try {
        if (root.lastElementChild !== overrideStyle) {
          root.appendChild(overrideStyle);
        }
        if (root.style.getPropertyValue('cursor') !== 'none' || root.style.getPropertyPriority('cursor') !== 'important') {
          root.style.setProperty('cursor', 'none', 'important');
        }
        if (
          document.body &&
          (document.body.style.getPropertyValue('cursor') !== 'none' ||
            document.body.style.getPropertyPriority('cursor') !== 'important')
        ) {
          document.body.style.setProperty('cursor', 'none', 'important');
        }
      } finally {
        syncingOverride = false;
      }
    };

    const show = () => {
      if (!isActive) {
        isActive = true;
        root.classList.add(styles.active);
        root.setAttribute(ACTIVE_ATTR, '1');
      }
      ensureOverrideLast();
    };

    const hide = () => {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      if (!isActive) return;
      isActive = false;
      syncingOverride = true;
      try {
        root.classList.remove(styles.active);
        root.removeAttribute(ACTIVE_ATTR);
        overrideStyle.remove();
        if (root.style.getPropertyValue('cursor') === 'none') {
          root.style.removeProperty('cursor');
        }
        if (document.body && document.body.style.getPropertyValue('cursor') === 'none') {
          document.body.style.removeProperty('cursor');
        }
      } finally {
        syncingOverride = false;
      }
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
        show();
      });
    };

    const leave = (event: PointerEvent) => {
      if (!event.relatedTarget || isNativeControl(event.relatedTarget)) hide();
    };

    // Re-assert portfolio cursor only if a custom-cursor extension injects a stylesheet
    // or overwrites inline cursor on <html> / <body> after page load.
    const observer = new MutationObserver((mutations) => {
      if (!isActive || syncingOverride) return;
      const shouldReassert = mutations.some((mutation) => {
        if (mutation.type === 'attributes') return true;
        for (const node of mutation.addedNodes) {
          if (node instanceof HTMLStyleElement || (node instanceof HTMLLinkElement && node.rel === 'stylesheet')) {
            return node !== overrideStyle;
          }
        }
        return false;
      });
      if (shouldReassert) ensureOverrideLast();
    });
    observer.observe(root, { attributes: true, attributeFilter: ['style'], childList: true });
    if (document.head) {
      observer.observe(document.head, { childList: true });
    }
    if (document.body) {
      observer.observe(document.body, { attributes: true, attributeFilter: ['style'], childList: true });
    }

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerout', leave);
    document.addEventListener('pointercancel', hide);
    window.addEventListener('blur', hide);
    motion.addEventListener('change', hide);
    finePointer.addEventListener('change', hide);
    return () => {
      observer.disconnect();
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
