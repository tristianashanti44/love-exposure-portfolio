"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { aboutProfile } from "@/lib/portfolio/about";
import { requireAdmin } from "./auth";

const input = z.object({
  profile: aboutProfile,
  portraitId: z.uuid().nullable(),
  publish: z.boolean(),
});

export async function saveAbout(value: unknown) {
  const { client } = await requireAdmin();
  const parsed = input.safeParse(value);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the About fields." };
  const { profile, portraitId, publish } = parsed.data;
  if (publish && !profile.name) return { error: "Enter a display name before publishing." };
  if (publish && (portraitId || profile.portraitLocal) && !profile.portraitAlt) {
    return { error: "Enter alt text for the portrait before publishing." };
  }
  const row = { profile, portrait_media_id: portraitId };
  const { error } = await client.from("about_content").upsert(
    publish ? [{ ...row, stage: "draft" }, { ...row, stage: "published" }] : [{ ...row, stage: "draft" }],
  );
  if (error) return { error: "The About page could not be saved. Check that the selected portrait is still available." };
  if (publish) revalidatePath("/about");
  return { error: null };
}
