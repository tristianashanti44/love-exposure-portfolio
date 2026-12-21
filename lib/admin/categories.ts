"use server";

import { z } from "zod";
import { categoryFields, mediaColumns } from "@/lib/portfolio/editor-fields";
import { getMediaInventory } from "@/lib/admin/media-inventory";
import { mediaId, selectionValue } from "@/lib/portfolio/media";
import { revalidateCategories } from "@/lib/portfolio/revalidation";
import { requireAdmin } from "./auth";

export async function getCategoryEditor(id: string) {
  const { client } = await requireAdmin();
  if (!mediaId.safeParse(id).success) return null;
  const [{ data: row, error }, { choices }] = await Promise.all([
    client.from("categories").select("name,slug,description,project_url,publication_status,thumbnail_local_path,thumbnail_media_id,rollover_local_path,rollover_media_id,background_local_path,background_media_id").eq("id", id).maybeSingle(),
    getMediaInventory(),
  ]);
  if (error) throw new Error("Could not load the category.");
  if (!row) return null;
  return {
    choices,
    initial: {
      name: row.name,
      slug: row.slug,
      description: row.description ?? "",
      projectUrl: row.project_url ?? "",
      thumbnail: selectionValue(row.thumbnail_local_path, row.thumbnail_media_id),
      rollover: selectionValue(row.rollover_local_path, row.rollover_media_id),
      background: selectionValue(row.background_local_path, row.background_media_id),
      status: row.publication_status === "published" ? "published" as const : "draft" as const,
    },
  };
}

export async function saveCategory(id: string | null, values: unknown) {
  const { client } = await requireAdmin();
  const parsed = categoryFields.safeParse(values);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return { errors: Object.fromEntries(Object.entries(fields).map(([name, errors]) => [name, errors?.[0]])) };
  }
  if (id && !z.uuid().safeParse(id).success) return { error: "Category not found." };
  const fields = parsed.data;
  const thumbnail = mediaColumns(fields.thumbnail);
  const rollover = mediaColumns(fields.rollover);
  const background = mediaColumns(fields.background);
  const input = {
    name: fields.name, slug: fields.slug, description: fields.description || null,
    publication_status: fields.status, thumbnail_local_path: thumbnail.local, thumbnail_media_id: thumbnail.upload,
    rollover_local_path: rollover.local, rollover_media_id: rollover.upload,
    background_local_path: background.local, background_media_id: background.upload,
  };
  const previous = id ? await client.from("categories").select("slug").eq("id", id).single() : null;
  if (previous?.error) return { error: "Could not load the saved category." };
  const result = id
    ? await client.from("categories").update(input).eq("id", id).select("id").single()
    : await client.rpc("append_category_with_background", {
      p_name: input.name, p_slug: input.slug, p_description: input.description ?? undefined, p_project_url: fields.projectUrl || undefined,
      p_publication_status: input.publication_status, p_thumbnail_local_path: input.thumbnail_local_path ?? undefined,
      p_thumbnail_media_id: input.thumbnail_media_id ?? undefined, p_rollover_local_path: input.rollover_local_path ?? undefined,
      p_rollover_media_id: input.rollover_media_id ?? undefined,
      p_background_local_path: input.background_local_path ?? undefined, p_background_media_id: input.background_media_id ?? undefined,
    });
  if (result.error?.code === "23505") return { errors: { slug: "This page URL is already in use." } };
  if (result.error) return { error: "Could not save the category. Check its fields and try again." };
  revalidateCategories(fields.slug, ...(previous?.data ? [previous.data.slug] : []));
  return id ? {} : { href: "/admin/categories/" + result.data + "/edit" };
}

export async function reorderCategories(original: string[], ordered: string[]) {
  const { client } = await requireAdmin();
  const categoryIds = z.array(z.uuid()).min(2);
  if (!categoryIds.safeParse(original).success || !categoryIds.safeParse(ordered).success) return { error: "Invalid category order." };
  const { data, error } = await client.rpc("reorder_categories", { p_original: original, p_ordered: ordered });
  if (error?.code === "PGRST202") return { error: "Category ordering is unavailable. The database needs the category ordering migration." };
  if (error) return { error: "Could not save the category order. Try again." };
  if (!data) return { error: "Categories changed. Reopen Arrange order and try again." };
  revalidateCategories();
  return {};
}

export async function removeCategory(id: string, confirmation: string) {
  const { client } = await requireAdmin();
  if (!z.uuid().safeParse(id).success || !z.string().trim().min(1).safeParse(confirmation).success) return { error: "Category not found." };
  const { data, error } = await client.rpc("delete_category", { p_category_id: id, p_confirmation: confirmation });
  if (error?.code === "P0002") return { error: "The category name did not match. Nothing was deleted." };
  if (error) return { error: "Could not remove the category. Try again." };
  revalidateCategories(data);
  return {};
}

export async function setCategoryStatus(id: string, status: "draft" | "published") {
  const { client } = await requireAdmin();
  if (!z.uuid().safeParse(id).success || !["draft", "published"].includes(status)) return { error: "Invalid category status." };
  const { data, error } = await client.from("categories").update({ publication_status: status }).eq("id", id).select("slug").single();
  if (error) return { error: "Could not change publication status. A published category needs a still cover." };
  revalidateCategories(data.slug);
  return {};
}
