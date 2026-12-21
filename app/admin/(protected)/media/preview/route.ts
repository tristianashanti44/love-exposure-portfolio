import { readFile } from "node:fs/promises";
import path from "node:path";
import { gifStill } from "@/lib/portfolio/gif-still";
import { readAdmin } from "@/lib/admin/auth";
import { portfolioAssets } from "@/lib/portfolio/local-assets";
import { mediaResponse } from "@/lib/portfolio/media-response";

export async function GET(request: Request) {
  const admin = await readAdmin();
  if (!admin) return new Response(null, { status: 404 });
  const asset = new URL(request.url).searchParams.get("asset") ?? "";
  try {
    let bytes: Buffer;
    if (asset.startsWith("local:")) {
      const local = portfolioAssets.find(item => item.kind === "gif" && "local:" + item.path === asset);
      if (!local) return new Response(null, { status: 404 });
      bytes = await readFile(path.join(process.cwd(), "public", local.path));
    } else if (asset.startsWith("upload:")) {
      const response = await mediaResponse(admin.client, { kind: "gif", id: asset.slice(7) }, true);
      if (!response.ok) return response;
      bytes = Buffer.from(await response.arrayBuffer());
    } else {
      return new Response(null, { status: 404 });
    }
    const thumbnail = await gifStill(bytes, 320, 240);
    return new Response(new Uint8Array(thumbnail), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
}
