import { createBrowserSupabase } from "@/lib/supabase/browser";

export type MediaUploadActions = {
  reserve: (input: { filename: string; mime: string; size: number }) => Promise<{ id: string; bucket: string; path: string } | { error: string }>;
  finish: (id: string) => Promise<{ error?: string }>;
  remove: (id: string) => Promise<{ error?: string }>;
};

export async function uploadMedia(file: File, { reserve, finish, remove }: MediaUploadActions) {
  let id: string | undefined;
  let failure = "Please try again.";
  try {
    const reservation = await reserve({ filename: file.name, mime: file.type, size: file.size });
    if ("error" in reservation) return { error: reservation.error };
    id = reservation.id;
    const { error } = await createBrowserSupabase().storage.from(reservation.bucket).upload(reservation.path, file, {
      contentType: file.type,
      upsert: false,
    });
    if (error) throw error;
    const result = await finish(id);
    if (!result.error) return { id };
    failure = result.error;
  } catch {
    // A failed upload can still have a reservation to remove.
  }
  if (id) {
    try {
      if ((await remove(id)).error) return { error: failure, cleanupId: id };
    } catch {
      return { error: failure, cleanupId: id };
    }
  }
  return { error: failure };
}
