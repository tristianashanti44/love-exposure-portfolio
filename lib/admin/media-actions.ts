"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { mediaBucket, mediaId, mediaLimit, mediaMime } from "@/lib/portfolio/media";
import { categoriesTag, homepageTag } from "@/lib/portfolio/revalidation";
import { requireAdmin } from "./auth";

const reservation = z.object({
  filename: z.string().trim().min(1).max(255),
  mime: mediaMime,
  size: z.number().int().min(1).max(mediaLimit),
});

export async function reserveMedia(input: unknown) {
  const { client } = await requireAdmin();
  const parsed = reservation.safeParse(input);
  if (!parsed.success) return { error: "Choose a supported image up to 10 MiB." };
  const { filename, mime, size } = parsed.data;
  const id = randomUUID();
  const bucket = mediaBucket(mime === "image/gif" ? "gif" : "still");
  const { error } = await client.from("media_assets").insert({
    id, bucket_id: bucket, object_path: id, original_filename: filename,
    mime_type: mime, byte_size: size, lifecycle_state: "uploading",
  });
  if (error) return { error: "Could not begin the upload." };
  revalidatePath("/admin/media");
  return { id, bucket, path: id };
}

export async function finishMedia(id: string) {
  const { client } = await requireAdmin();
  if (!mediaId.safeParse(id).success) return { error: "Invalid upload." };
  const { data: asset } = await client.from("media_assets")
    .select("bucket_id,mime_type,byte_size,lifecycle_state").eq("id", id).maybeSingle();
  if (!asset) return { error: "Upload not found." };
  if (asset.lifecycle_state === "ready") return {};
  const { data: file, error } = await client.storage.from(asset.bucket_id).download(id);
  if (error || !file || file.size !== asset.byte_size || file.size > mediaLimit) return { error: "The stored file could not be verified." };

  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, failOn: "warning" });
    const metadata = await image.metadata();
    if ("image/" + metadata.format !== asset.mime_type) return { error: "The file does not match its declared image type." };
    await image.resize(1, 1).toBuffer();
    const { error: finalizeError } = await client.rpc("finalize_media_upload", {
      p_media_id: id, p_width: metadata.width, p_height: metadata.pageHeight ?? metadata.height,
    });
    if (finalizeError) {
      // A network or provider response can be ambiguous after the database
      // transition. Preserve a verified ready row instead of cleaning it up.
      const { data: current } = await client.from("media_assets").select("lifecycle_state").eq("id", id).maybeSingle();
      if (current?.lifecycle_state !== "ready") return { error: "Could not finish the upload." };
    }
  } catch {
    return { error: "The selected file could not be decoded as an image." };
  }
  revalidatePath("/admin/media");
  return {};
}

export async function removeMedia(id: string) {
  const { client } = await requireAdmin();
  if (!mediaId.safeParse(id).success) return { error: "Invalid upload." };
  const { data: asset, error: loadError } = await client.from("media_assets").select("bucket_id").eq("id", id).maybeSingle();
  if (loadError) return { error: "Could not check this upload." };
  if (!asset) return {};
  const { error: reservationError } = await client.rpc("reserve_media_cleanup", { p_media_id: id });
  if (reservationError) return { error: "This upload is in use or removal could not start." };
  const { error: removeError } = await client.storage.from(asset.bucket_id).remove([id]);
  const { error: finishError } = await client.rpc("finish_media_cleanup", { p_media_id: id, p_storage_deleted: !removeError });
  revalidatePath("/admin/media");
  return removeError || finishError ? { error: "Removal is pending. Try again." } : {};
}

export async function updateMediaAlt(id: string, alt: string) {
  const { client } = await requireAdmin();
  if (!mediaId.safeParse(id).success || !z.string().max(500).safeParse(alt).success) return { error: "Enter valid alt text up to 500 characters." };
  const { error } = await client.from("media_assets").update({ alt_text: alt.trim() }).eq("id", id).eq("lifecycle_state", "ready").select("id").single();
  if (error) return { error: "Could not save the alt text." };
  updateTag(categoriesTag);
  updateTag(homepageTag);
  revalidatePath("/admin/media");
  return {};
}
