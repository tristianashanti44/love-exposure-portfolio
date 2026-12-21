import { readFile } from "node:fs/promises";
import path from "node:path";
import { gifStill } from "@/lib/portfolio/gif-still";
import { portfolioAssets } from "@/lib/portfolio/local-assets";
import { mediaResponse } from "@/lib/portfolio/media-response";
import { createPublicSupabase } from "@/lib/supabase/public";

export async function GET(request: Request) {
  const asset = new URL(request.url).searchParams.get("asset") ?? "";
  try {
    let bytes: Buffer;
    if (asset.startsWith("local:")) {
      const local = portfolioAssets.find(item => item.kind === "gif" && "local:" + item.path === asset);
      if (!local) return new Response(null, { status: 404 });
      bytes = await readFile(path.join(process.cwd(), "public", local.path));
    } else if (asset.startsWith("upload:")) {
      const response = await mediaResponse(createPublicSupabase(), { kind: "gif", id: asset.slice(7) });
      if (!response.ok) return response;
      bytes = Buffer.from(await response.arrayBuffer());
    } else {
      return new Response(null, { status: 404 });
    }
    const still = await gifStill(bytes, 1440, 900);
    return new Response(new Uint8Array(still), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
}
