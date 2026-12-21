import { z } from "zod";
import { categorySlug, homepageDestination, projectDestination } from "./validation";
import { portfolioAssets } from "./local-assets";

const requiredTitle = z.string().trim().min(1, "Enter a title.");
const categoryName = z.string().trim().min(1, "Enter a category name.").max(120, "Keep the category name under 120 characters.");
const optionalText = z.string().trim();

export function mediaSelection(kind: "still" | "gif" | "any") {
  return z.string().refine((value) => {
    if (!value) return true;
    if (value.startsWith("upload:")) return z.uuid().safeParse(value.slice(7)).success;
    const asset = portfolioAssets.find((entry) => value === "local:" + entry.path);
    return Boolean(asset && (kind === "any" || asset.kind === kind));
  }, "Choose an available media file of the requested type.");
}

export const homepageFields = z.object({
  title: requiredTitle,
  description: optionalText,
  media: mediaSelection("any"),
  ctaLabel: optionalText,
  ctaUrl: optionalText,
  heroVisible: z.boolean(),
  worksHeading: requiredTitle,
  worksVisible: z.boolean(),
}).superRefine(({ ctaLabel, ctaUrl }, context) => {
  if (ctaUrl && !ctaLabel) context.addIssue({ code: "custom", path: ["ctaLabel"], message: "Enter a label for this link." });
  if (ctaLabel && !ctaUrl) context.addIssue({ code: "custom", path: ["ctaUrl"], message: "Enter a destination for this label." });
  if (ctaUrl && !homepageDestination.safeParse(ctaUrl).success) {
    context.addIssue({ code: "custom", path: ["ctaUrl"], message: "Enter a site path beginning with / or an HTTPS URL." });
  }
});

export const categoryFields = z.object({
  name: categoryName,
  slug: categorySlug,
  description: optionalText,
  projectUrl: z.union([z.literal(""), projectDestination]),
  thumbnail: mediaSelection("still"),
  rollover: mediaSelection("gif"),
  background: mediaSelection("gif").default(""),
  status: z.enum(["draft", "published"]),
}).refine(({ status, thumbnail }) => status === "draft" || Boolean(thumbnail), {
  path: ["thumbnail"],
  message: "Choose a still cover before publishing.",
});

export type HomepageFields = z.infer<typeof homepageFields>;
export type CategoryFields = z.infer<typeof categoryFields>;

export function mediaColumns(value: string) {
  return {
    local: value.startsWith("local:") ? value.slice(6) : null,
    upload: value.startsWith("upload:") ? value.slice(7) : null,
  };
}
