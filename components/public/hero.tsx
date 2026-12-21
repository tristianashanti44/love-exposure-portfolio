"use client";
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { HomeView } from '@/lib/portfolio/types';

export function Hero({ title, description, cta, backdrop, backdropStill, children, heroVisible = true, embedded = false }: Pick<HomeView, 'title' | 'description' | 'cta' | 'backdrop' | 'backdropStill'> & { children?: React.ReactNode; heroVisible?: boolean; embedded?: boolean }) {
  const [paused, setPaused] = useState(true);
  const ref = useRef<HTMLElement>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { setPaused(media.matches); };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  useGSAP(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.from('.hero-content', { opacity: 0, y: 15, duration: .6 });
    }
  }, { scope: ref });

  const animated = backdrop?.kind === 'gif';
  const visibleMedia = animated && paused ? (backdropStill?.kind === 'still' ? backdropStill : null) : backdrop;
  const Container = embedded ? "div" : "main";
  return (
    <Container className="home-view">
      {heroVisible && visibleMedia && <div className="home-backdrop">
        {/* eslint-disable-next-line @next/next/no-img-element -- CMS backdrops can lack intrinsic dimensions. */}
        <img key={visibleMedia.url} className="fish" src={visibleMedia.url} alt={visibleMedia.alt} onLoad={() => setLoadedUrl(visibleMedia.url)} onError={event => { event.currentTarget.style.visibility = 'hidden'; setLoadedUrl(null); }} />
        {loadedUrl === visibleMedia.url && <div className="hero-scrim" />}
      </div>}
      {heroVisible && <section className="hero" ref={ref}>
      <div className="hero-content">
        <Image className="portrait" src="/portfolio-assets/Logo.png" alt="" width={628} height={360} />
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        {cta && <a href={cta.url}>{cta.label}</a>}
      </div>
      </section>}
      {children}
    </Container>
  );
}
