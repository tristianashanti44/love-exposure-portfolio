const youtubeHosts = new Set(["youtube.com", "www.youtube.com", "m.youtube.com"]);

export function parseYouTubeUrl(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:") return null;
    let videoId: string | null = null;
    if (url.hostname === "youtu.be") {
      const parts = url.pathname.split("/").filter(Boolean);
      videoId = parts.length === 1 ? parts[0] : null;
    } else if (youtubeHosts.has(url.hostname)) {
      const parts = url.pathname.split("/").filter(Boolean);
      if (url.pathname === "/watch") videoId = url.searchParams.get("v");
      else if (parts.length === 2 && (parts[0] === "embed" || parts[0] === "shorts")) videoId = parts[1];
    }
    return videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
      ? { videoId, url: `https://www.youtube.com/watch?v=${videoId}` }
      : null;
  } catch {
    return null;
  }
}
