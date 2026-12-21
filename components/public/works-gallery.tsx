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
    <Link ref={ref} href={`/works/${category.slug}`} className="work-card"
      onPointerEnter={event => {
        if (event.pointerType === 'mouse' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setHover(true);
      }}
      onPointerLeave={() => setHover(false)}>
      <div className="cover">
        <MediaImage key={category.cover.url} media={category.cover} />
        {/* eslint-disable-next-line @next/next/no-img-element -- Uploaded rollovers can lack intrinsic dimensions. */}
        {hover && rollover && <img className="rollover" src={rollover.url} alt="" width={rollover.width} height={rollover.height} onLoad={event => reveal(event.currentTarget)} onError={event => { event.currentTarget.style.display = 'none'; }} />}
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
    if (cards?.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.from(cards, { opacity: 0, y: 15, duration: .5, stagger: .05 });
    }
  }, { dependencies: [hasCategories], revertOnUpdate: true });
  return hasCategories ? <div className="works-grid" ref={ref}>{categories.map(category => <Card key={category.slug} category={category} />)}</div> : <p className="works-empty">No work to show yet.</p>;
}
