import { z } from "zod";
import { portfolioAssets } from "./local-assets";
import type { MediaView } from "./types";

const mimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export const mediaMime = z.enum(mimeTypes);
export const mediaLimit = 10 * 1024 * 1024;
export const mediaId = z.uuid();

export function mediaFileError(file: { type: string; size: number } | null) {
  if (!file) return "Choose a file first.";
  if (!mediaMime.safeParse(file.type).success) return "Choose a JPEG, PNG, WebP or GIF.";
  if (!file.size || file.size > mediaLimit) return "Choose an image up to 10 MiB.";
  return null;
}

export function mediaBucket(kind: MediaView["kind"]) {
  return kind === "gif" ? "portfolio-animations" : "portfolio-assets";
}

export function resolveLocalMedia(path: string | null): MediaView | null {
  const asset = portfolioAssets.find((entry) => entry.path === path);
  return asset ? { url: asset.path, kind: asset.kind, width: asset.width, height: asset.height, alt: "" } : null;
}

export function heroStill(media: MediaView | null) {
  return media?.url === "/portfolio-assets/GoldFishGIF.gif"
    ? resolveLocalMedia("/portfolio-assets/GoldFishStill.png")
    : null;
}

export function selectionValue(local: string | null, upload: string | null) {
  return local ? "local:" + local : upload ? "upload:" + upload : "";
}
