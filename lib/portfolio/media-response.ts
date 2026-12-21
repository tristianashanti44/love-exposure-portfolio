import { mediaBucket, mediaId, mediaMime } from "./media";
import type { createPublicSupabase } from "@/lib/supabase/public";

const privateCache = { "Cache-Control": "private, no-store" };

export async function mediaResponse(client: ReturnType<typeof createPublicSupabase>, asset: { kind: string; id: string }, admin = false) {
  const { kind, id } = asset;
  if ((kind !== "gif" && kind !== "still") || !mediaId.safeParse(id).success) {
    return new Response(null, { status: 404, headers: privateCache });
  }
  const query = admin
    ? client.from("media_assets").select("mime_type").eq("id", id).eq("lifecycle_state", "ready")
    : client.from("public_media_assets").select("mime_type").eq("id", id);
  const { data, error } = await query.maybeSingle();
  if (error) return new Response(null, { status: 503, headers: privateCache });
  const mime = mediaMime.safeParse(data?.mime_type);
  if (!mime.success || (kind === "gif") !== (mime.data === "image/gif")) {
    return new Response(null, { status: 404, headers: privateCache });
  }
  const { data: file, error: storageError } = await client.storage.from(mediaBucket(kind)).download(id);
  if (storageError || !file) return new Response(null, { status: 404, headers: privateCache });
  return new Response(file.stream(), { headers: {
    "Content-Type": mime.data,
    "X-Content-Type-Options": "nosniff",
    ...privateCache,
  } });
}
