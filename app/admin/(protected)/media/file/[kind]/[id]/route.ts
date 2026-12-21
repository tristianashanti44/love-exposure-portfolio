import { mediaResponse } from "@/lib/portfolio/media-response";
import { readAdmin } from "@/lib/admin/auth";

export async function GET(_request: Request, { params }: RouteContext<"/admin/media/file/[kind]/[id]">) {
  const admin = await readAdmin();
  if (!admin) return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  return mediaResponse(admin.client, await params, true);
}
