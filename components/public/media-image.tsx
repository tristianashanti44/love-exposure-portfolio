"use client";
import { useEffect, useRef, useState } from 'react';
import type { MediaView } from '@/lib/portfolio/types';

export function MediaImage({ media, className }: { media: MediaView; className?: string }) {
  const [failed, setFailed] = useState(false);
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (image.current?.complete && !image.current.naturalWidth) setFailed(true);
  }, [media.url]);
  if (failed || media.missing) return <span className="missing" role="img" aria-label={media.alt || 'Image unavailable'}>Image unavailable</span>;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- Uploaded media can lack intrinsic dimensions.
    <img
      ref={image}
      className={className}
      src={media.url}
      alt={media.alt}
      width={media.width}
      height={media.height}
      onError={() => setFailed(true)}
    />
  );
}
