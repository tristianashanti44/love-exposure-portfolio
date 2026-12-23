"use client";
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import type { CategoryView } from '@/lib/portfolio/types';
import { MediaImage } from './media-image';

function Card({ category }: { category: CategoryView }) {
  const [hover, setHover] = useState(false);
  const ref = useRef<HTMLAnchorElement>(null);
  const { contextSafe } = useGSAP({ scope: ref });
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stop = () => {
      if (media.matches) {
        const rollover = ref.current?.querySelector('.rollover');
        if (rollover) gsap.killTweensOf(rollover);
        setHover(false);
      }
    };
    media.addEventListener('change', stop);
    return () => media.removeEventListener('change', stop);
  }, []);
  const reveal = contextSafe((image: HTMLImageElement) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(image, { opacity: 0 }, { opacity: 1, duration: .2 });
  });
  const rollover = category.rollover ?? (category.slug === 'internship' && category.cover.url === '/portfolio-assets/InternshipThumbnail.png'
    ? { url: '/portfolio-assets/InternshipHover.jpg', width: 1381, height: 1080 }
    : null);
  return (
    <Link
      ref={ref}
      href={`/works/${category.slug}`}
      className="work-card"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setHover(true);
      }}
      onPointerLeave={() => setHover(false)}
    >
      <div className="work-print-stack">
        <div className="work-backing-deep" aria-hidden="true" />
        <div className="work-backing" aria-hidden="true" />
        <span className="work-lace-tape" data-work-lace aria-hidden="true" />
        <div className="work-frame">
          <div className="cover">
            <MediaImage key={category.cover.url} media={category.cover} />
            {hover && rollover && (
              // eslint-disable-next-line @next/next/no-img-element -- Uploaded rollovers can lack intrinsic dimensions.
              <img
                className="rollover"
                src={rollover.url}
                alt=""
                width={rollover.width}
                height={rollover.height}
                decoding="async"
                onLoad={event => reveal(event.currentTarget)}
                onError={event => { event.currentTarget.style.display = 'none'; }}
              />
            )}
            <span className="cover-patina" data-photo-patina aria-hidden="true" />
          </div>
        </div>
      </div>
      <span>{category.name}</span>
    </Link>
  );
}

export function Gallery({ categories }: { categories: CategoryView[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const hasCategories = categories.length > 0;
  useGSAP(() => {
    const cards = ref.current?.querySelectorAll('.work-card');
    if (!cards?.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const animateIn = () => {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.48, stagger: 0.055, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    };

    animateIn();
    const onEnter = () => animateIn();
    window.addEventListener('love-exposure:entered', onEnter);
    return () => window.removeEventListener('love-exposure:entered', onEnter);
  }, { dependencies: [hasCategories], revertOnUpdate: true });
  return hasCategories ? (
    <div className="works-grid" ref={ref}>
      {categories.map(category => <Card key={category.slug} category={category} />)}
    </div>
  ) : (
    <p className="works-empty">No work to show yet.</p>
  );
}
