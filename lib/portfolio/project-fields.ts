import { z } from "zod";
import { parseYouTubeUrl } from "./youtube";

const optionalText = z.string().trim().max(5000, "Keep this under 5,000 characters.");

export const projectFields = z.object({
  title: z.string().trim().min(1, "Enter a project title.").max(180, "Keep the project title under 180 characters."),
  youtubeUrl: z.string().trim().min(1, "Paste a YouTube video URL.").refine((value) => Boolean(parseYouTubeUrl(value)), "Enter a valid YouTube watch, short, embed, or Shorts URL."),
  description: optionalText,
  contribution: optionalText,
  year: z.string().trim().refine((value) => !value || /^\d{4}$/.test(value), "Enter a four-digit year."),
  credits: optionalText,
  displayOrder: z.string().trim().regex(/^\d+$/, "Enter a non-negative display order."),
  status: z.enum(["draft", "published"]),
});

export type ProjectFields = z.infer<typeof projectFields>;
