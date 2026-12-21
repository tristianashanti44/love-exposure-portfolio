import type { MediaChoice } from "@/components/admin/media-picker";
import type { MediaUpload } from "@/components/admin/media-library";
import { portfolioAssets } from "@/lib/portfolio/local-assets";
import { requireAdmin } from "./auth";

export async function getMediaInventory() {
  const { client } = await requireAdmin();
  const { data, error } = await client.from("media_assets")
    .select("id,original_filename,mime_type,width,height,alt_text,lifecycle_state")
    .order("created_at", { ascending: false });
  if (error) throw new Error("The media library could not be loaded.");

  const choices: MediaChoice[] = portfolioAssets.map(({ path, name, kind, width, height }) => ({
    value: "local:" + path,
    label: name,
    media: { url: path, kind, width, height, alt: "" },
  }));
  const uploads: MediaUpload[] = data.map((asset) => {
    const kind = asset.mime_type === "image/gif" ? "gif" : "still";
    const choice: MediaChoice | null = asset.lifecycle_state === "ready" ? {
      value: "upload:" + asset.id,
      label: asset.original_filename,
      media: {
        url: "/admin/media/file/" + kind + "/" + asset.id,
        kind,
        width: asset.width ?? undefined,
        height: asset.height ?? undefined,
        alt: asset.alt_text ?? "",
      },
    } : null;
    if (choice) choices.push(choice);
    return {
      id: asset.id,
      filename: asset.original_filename,
      alt: asset.alt_text ?? "",
      state: asset.lifecycle_state as MediaUpload["state"],
      choice,
    };
  });
  return { choices, uploads };
}
