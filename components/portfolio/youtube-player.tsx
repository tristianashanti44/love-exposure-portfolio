"use client";

import { LoadingIndicator } from "@/components/loading-indicator";
import { useState } from "react";

let preconnected = false;

function warmYouTubeConnections() {
  if (preconnected || typeof document === "undefined") return;
  preconnected = true;
  for (const href of ["https://www.youtube-nocookie.com", "https://i.ytimg.com"]) {
    if (document.querySelector(`link[rel="preconnect"][href="${href}"]`)) continue;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    document.head.appendChild(link);
  }
}

export function YouTubePlayer({
  videoId,
  title,
  showLoading = true,
}: {
  videoId: string;
  title: string;
  showLoading?: boolean;
}) {
  const [activatedFor, setActivatedFor] = useState<string | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [fallbackFor, setFallbackFor] = useState<string | null>(null);

  const isActivated = activatedFor === videoId;
  const isLoaded = loadedFor === videoId;
  const useFallbackPoster = fallbackFor === videoId;
  const posterUrl = useFallbackPoster
    ? `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
    : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0&playsinline=1`;

  return (
    <div className="youtube-player" aria-label={`${title} video preview`}>
      {isActivated ? (
        <div className="youtube-player-frame">
          <iframe
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            onLoad={() => setLoadedFor(videoId)}
          />
          {showLoading && !isLoaded && (
            <p className="youtube-player-message" role="status">
              <LoadingIndicator>Loading video…</LoadingIndicator>
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          className="youtube-facade"
          aria-label={`Play ${title}`}
          onPointerEnter={warmYouTubeConnections}
          onFocus={warmYouTubeConnections}
          onClick={() => {
            warmYouTubeConnections();
            setActivatedFor(videoId);
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- External YouTube poster thumbnails load directly from i.ytimg.com. */}
          <img
            className="youtube-poster"
            src={posterUrl}
            alt=""
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            onError={() => {
              if (!useFallbackPoster) setFallbackFor(videoId);
            }}
          />
          <span className="youtube-play-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.02-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
