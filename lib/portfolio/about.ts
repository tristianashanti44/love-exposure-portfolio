import { z } from "zod";
import { resolveLocalMedia } from "./media";

export const aboutProfile = z.object({
  name: z.string().trim().max(120),
  roles: z.string().trim().max(160),
  education: z.string().trim().max(160),
  bio: z.string().trim().max(2000),
  email: z.string().trim().max(254).pipe(z.union([z.literal(""), z.email()])),
  portraitLocal: z.string().refine((path) => path === "" || resolveLocalMedia(path)?.kind === "still"),
  portraitAlt: z.string().trim().max(250),
  socials: z.array(z.object({
    label: z.string().trim().min(1).max(60),
    url: z.url({ protocol: /^https?$/ }).max(500),
  })).max(12),
});

export type AboutProfile = z.infer<typeof aboutProfile>;

export function aboutPortrait(profile: AboutProfile, mediaId: string | null, admin = false) {
  if (mediaId) return `${admin ? "/admin/media/file" : "/media"}/still/${mediaId}`;
  return resolveLocalMedia(profile.portraitLocal)?.url;
}
