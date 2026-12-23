"use client";
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SoundToggle } from './sound-toggle';

function Links({ close, worksHref }: { close?: () => void; worksHref: string }) {
  const path = usePathname();
  return <nav aria-label="Main navigation">
    <Link href={worksHref} onClick={close} aria-current={path === "/" || path.startsWith("/works/") ? "page" : undefined}>Works</Link>
    <Link href="/about" onClick={close} aria-current={path === "/about" ? "page" : undefined}>About</Link>
    <Link href="/contact" onClick={close} aria-current={path === "/contact" ? "page" : undefined}>Contact</Link>
  </nav>;
}

export function PublicShell({ children, worksVisible }: { children: React.ReactNode; worksVisible: boolean }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const worksHref = worksVisible ? '/#works' : '/';

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLElement>('button')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); }
      if (event.key !== 'Tab') return;
      const items = dialog.current?.querySelectorAll<HTMLElement>('button, a[href]');
      if (!items?.length) return;
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.body.style.overflow = previous; document.removeEventListener('keydown', key); };
  }, [open]);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 933px)');
    const resize = () => { if (media.matches) setOpen(false); };
    media.addEventListener('change', resize);
    return () => media.removeEventListener('change', resize);
  }, []);
  useGSAP(() => {
    if (open && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) gsap.fromTo(dialog.current, { opacity: 0 }, { opacity: 1, duration: .2 });
  }, { dependencies: [open], scope: dialog, revertOnUpdate: true });

  return <div className="public-shell">
    <aside className="sidebar" inert={open}>
      <Links worksHref={worksHref} />
      {path.startsWith('/works/') && (
        <div className="sidebar-meta">
          <Link href={worksHref} className="sidebar-back">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M7.75 2.5L4.25 6L7.75 9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            All Works
          </Link>
        </div>
      )}
    </aside>
    <SoundToggle inert={open} />
    <header className="mobile-header" inert={open}>
      <Link href="/" className="mobile-brand" aria-label="Love Exposure home"><Image src="/portfolio-assets/Logo.png" alt="" width={100} height={65} /></Link>
      <button ref={trigger} onClick={() => setOpen(true)} aria-expanded={open} aria-haspopup="dialog" aria-label="Menu"><span aria-hidden="true">&#9776;</span></button>
    </header>
    {open && <div className="mobile-menu" role="dialog" aria-modal="true" aria-label="Navigation" ref={dialog}>
      <button className="close" onClick={() => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); }} aria-label="Close menu">&#215;</button>
      <Links worksHref={worksHref} close={() => setOpen(false)} />
    </div>}
    <div className="public-content" key={path} inert={open}>{children}<footer>Thank you for visiting.</footer></div>
  </div>;
}
