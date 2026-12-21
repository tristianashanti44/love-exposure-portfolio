import { MediaLibrary } from "@/components/admin/media-library";
import { finishMedia, removeMedia, reserveMedia, updateMediaAlt } from "@/lib/admin/media-actions";
import { getMediaInventory } from "@/lib/admin/media-inventory";

export default async function MediaPage() {
  const inventory = await getMediaInventory();
  return <MediaLibrary {...inventory} reserve={reserveMedia} finish={finishMedia} remove={removeMedia} updateAlt={updateMediaAlt} />;
}
