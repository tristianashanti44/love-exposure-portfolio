"use client";

import { LoadingIndicator } from "@/components/loading-indicator";
import { useEffect, useRef, useState } from "react";

type YouTubePlayerInstance = { destroy: () => void };
type YouTubePlayerOptions = {
  videoId: string;
  playerVars: { rel: 0; playsinline: 1 };
  events: { onReady: () => void; onError: () => void };
};
type YouTubeApi = { Player: new (element: HTMLElement, options: YouTubePlayerOptions) => YouTubePlayerInstance };

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;

function loadYouTubeApi() {
  if (typeof window === "undefined") return Promise.reject(new Error("YouTube is only available in the browser."));
  if (window.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;

  apiPromise = new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => reject(new Error("YouTube preview timed out.")), 10_000);
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      window.clearTimeout(timeout);
      resolve();
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    if (existing) return;
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      reject(new Error("YouTube preview could not load."));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

export function YouTubePlayer({ videoId, title, showLoading = false }: { videoId: string; title: string; showLoading?: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const [playerState, setPlayerState] = useState<{ videoId: string; status: "loading" | "ready" | "error" }>({ videoId, status: "loading" });
  const status = playerState.videoId === videoId ? playerState.status : "loading";

  useEffect(() => {
    let cancelled = false;
    void loadYouTubeApi().then(() => {
      if (cancelled || !frameRef.current || !window.YT?.Player) return;
      playerRef.current?.destroy();
      const decorateFrame = () => {
        const iframe = frameRef.current?.querySelector("iframe");
        if (iframe) {
          iframe.title = title;
          iframe.loading = "lazy";
        }
      };
      const mount = document.createElement("div");
      frameRef.current.replaceChildren(mount);
      playerRef.current = new window.YT.Player(mount, {
        videoId,
        playerVars: { rel: 0, playsinline: 1 },
        events: {
          onReady: () => { decorateFrame(); if (!cancelled) setPlayerState({ videoId, status: "ready" }); },
          onError: () => { decorateFrame(); if (!cancelled) setPlayerState({ videoId, status: "error" }); },
        },
      });
    }).catch(() => {
      if (!cancelled) setPlayerState({ videoId, status: "error" });
    });
    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [title, videoId]);

  return <div className="youtube-player" aria-label={`${title} video preview`}>
    <div ref={frameRef} className="youtube-player-frame" />
    {showLoading && status === "loading" && <p className="youtube-player-message" role="status"><LoadingIndicator>Loading preview…</LoadingIndicator></p>}
    {status === "error" && <p className="youtube-player-message" role="alert">Preview unavailable here. Use Watch on YouTube below.</p>}
  </div>;
}
