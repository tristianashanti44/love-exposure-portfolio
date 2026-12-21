import { z } from "zod";

const localOrigin = "https://love-exposure.invalid";

function parseDestination(value: string, base?: string) {
  if (value.includes("\\") || /\s/.test(value)) return null;
  try {
    const url = new URL(value, base);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

export const projectDestination = z.string().refine((value) => (
  /^https:\/\//i.test(value) && parseDestination(value)?.protocol === "https:"
), "Enter an HTTPS URL.");

export const homepageDestination = z.string().refine((value) => (
  value.startsWith("/") && !value.startsWith("//")
    ? parseDestination(value, localOrigin)?.origin === localOrigin
    : projectDestination.safeParse(value).success
), "Enter a site path beginning with / or an HTTPS URL.");

export const categorySlug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and single hyphens.");

export function suggestCategorySlug(name: string) {
  return name.normalize("NFKD").toLowerCase().replace(/\p{Mark}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
