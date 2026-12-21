"use client";

import { useEffect, useRef, useState } from "react";
import type { MediaView } from "@/lib/portfolio/types";

export function CategoryBackground({ media }: { media: MediaView }) {
  const [stillReady, setStillReady] = useState(false);
  const [stillFailed, setStillFailed] = useState(false);
  const [animationFailed, setAnimationFailed] = useState(false);
  const [motion, setMotion] = useState(false);
  const stillRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const still = stillRef.current;
    if (still?.complete) {
      setStillReady(true);
      if (!still.naturalWidth) setStillFailed(true);
    }
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setMotion(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  const asset = media.url.startsWith("/media/gif/") ? "upload:" + media.url.slice("/media/gif/".length) : "local:" + media.url;
  if (stillFailed && (!motion || animationFailed)) return null;
  return <div className="category-background" aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element -- The route provides an optimized first frame. */}
    {!stillFailed && <img ref={stillRef} src={"/media/preview?asset=" + encodeURIComponent(asset)} alt="" onLoad={() => setStillReady(true)} onError={() => { setStillFailed(true); setStillReady(true); }} />}
    {/* eslint-disable-next-line @next/next/no-img-element -- Animation is loaded only after the still. */}
    {stillReady && motion && !animationFailed && <img src={media.url} alt="" onError={() => setAnimationFailed(true)} />}
    <div className="category-background-scrim" />
  </div>;
}
