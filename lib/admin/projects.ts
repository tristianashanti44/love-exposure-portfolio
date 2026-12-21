"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { projectFields, type ProjectFields } from "@/lib/portfolio/project-fields";
import { revalidateCategories } from "@/lib/portfolio/revalidation";
import { parseYouTubeUrl } from "@/lib/portfolio/youtube";
import { requireAdmin } from "./auth";

export type ProjectEditor = {
  id: string;
  initial: ProjectFields;
};

export async function getProjectEditor(categoryId: string, projectId: string): Promise<ProjectEditor | null> {
  const { client } = await requireAdmin();
  if (!z.uuid().safeParse(categoryId).success || !z.uuid().safeParse(projectId).success) return null;
  const { data, error } = await client.from("projects")
    .select("id,title,youtube_url,description,contribution,year,credits,display_order,publication_status")
    .eq("id", projectId).eq("category_id", categoryId).maybeSingle();
  if (error) throw new Error("Could not load the project.");
  if (!data) return null;
  return {
    id: data.id,
    initial: {
      title: data.title,
      youtubeUrl: data.youtube_url,
      description: data.description ?? "",
      contribution: data.contribution ?? "",
      year: data.year ? String(data.year) : "",
      credits: data.credits ?? "",
      displayOrder: String(data.display_order),
      status: data.publication_status === "published" ? "published" : "draft",
    },
  };
}

export async function saveProject(categoryId: string, projectId: string | null, values: unknown) {
  const { client } = await requireAdmin();
  if (!z.uuid().safeParse(categoryId).success || (projectId && !z.uuid().safeParse(projectId).success)) return { error: "Project not found." };
  const parsed = projectFields.safeParse(values);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return { errors: Object.fromEntries(Object.entries(fields).map(([name, errors]) => [name, errors?.[0]])) };
  }
  const youtube = parseYouTubeUrl(parsed.data.youtubeUrl);
  if (!youtube) return { errors: { youtubeUrl: "Enter a valid YouTube watch, short, embed, or Shorts URL." } };
  const { data: category, error: categoryError } = await client.from("categories").select("slug").eq("id", categoryId).maybeSingle();
  if (categoryError) return { error: "Could not load the category." };
  if (!category) return { error: "Category not found." };
  const input = {
    title: parsed.data.title,
    youtube_url: youtube.url,
    youtube_video_id: youtube.videoId,
    description: parsed.data.description || null,
    contribution: parsed.data.contribution || null,
    year: parsed.data.year ? Number(parsed.data.year) : null,
    credits: parsed.data.credits || null,
    display_order: Number(parsed.data.displayOrder),
    publication_status: parsed.data.status,
  };
  const result = projectId
    ? await client.from("projects").update(input).eq("id", projectId).eq("category_id", categoryId).select("id").single()
    : await client.from("projects").insert({ ...input, category_id: categoryId }).select("id").single();
  if (result.error?.code === "PGRST116") return { error: "Project not found in this category." };
  if (result.error) return { error: "Could not save the project. Check its fields and try again." };
  revalidateCategories(category.slug);
  revalidatePath(`/admin/categories/${categoryId}/projects`);
  revalidatePath(`/works/${category.slug}`);
  revalidatePath(`/works/${category.slug}/projects/${result.data.id}`);
  return {};
}

export async function removeProject(categoryId: string, projectId: string) {
  const { client } = await requireAdmin();
  if (!z.uuid().safeParse(categoryId).success || !z.uuid().safeParse(projectId).success) return { error: "Project not found." };
  const { data: category, error: categoryError } = await client.from("categories").select("slug").eq("id", categoryId).maybeSingle();
  if (categoryError) return { error: "Could not load the category." };
  if (!category) return { error: "Category not found." };
  const { error } = await client.from("projects").delete().eq("id", projectId).eq("category_id", categoryId);
  if (error) return { error: "Could not delete the project. Try again." };
  revalidateCategories(category.slug);
  revalidatePath(`/admin/categories/${categoryId}/projects`);
  revalidatePath(`/works/${category.slug}`);
  revalidatePath(`/works/${category.slug}/projects/${projectId}`);
  return {};
}
