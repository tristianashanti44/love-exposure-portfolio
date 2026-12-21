import { revalidatePath, updateTag } from "next/cache";

export const homepageTag = "portfolio-homepage";
export const categoriesTag = "portfolio-categories";

export const categoryTag = (slug: string) => "portfolio-category:" + slug;

export function revalidateHomepage() {
  updateTag(homepageTag);
  revalidatePath("/");
}

export function revalidateCategories(...slugs: string[]) {
  updateTag(categoriesTag);
  revalidatePath("/");
  for (const slug of new Set(slugs)) {
    updateTag(categoryTag(slug));
    revalidatePath("/works/" + slug);
  }
}
