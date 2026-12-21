import { CategoryList, type CategoryListItem } from "@/components/admin/category-list";
import { requireAdmin } from "@/lib/admin/auth";
import { getCategoryEditor, reorderCategories, removeCategory, saveCategory, setCategoryStatus } from "@/lib/admin/categories";
import { getMediaInventory } from "@/lib/admin/media-inventory";
import { resolveLocalMedia } from "@/lib/portfolio/media";
import { notFound } from "next/navigation";

export default async function Categories({ searchParams }: PageProps<"/admin/categories">) {
  const { client } = await requireAdmin();
  const params = await searchParams;
  const editId = typeof params.edit === "string" ? params.edit : null;
  const [{ data, error }, { data: projects, error: projectsError }, { choices }] = await Promise.all([
    client.from("categories").select("id,name,slug,publication_status,display_order,thumbnail_local_path,thumbnail_media_id").order("display_order").order("id"),
    client.from("projects").select("category_id"),
    getMediaInventory(),
  ]);
  if (error || projectsError) throw new Error("Could not load the categories.");
  const editor = editId ? await getCategoryEditor(editId) : null;
  if (editId && !editor) notFound();
  const projectCounts = new Map<string, number>();
  for (const project of projects ?? []) projectCounts.set(project.category_id, (projectCounts.get(project.category_id) ?? 0) + 1);
  return <CategoryList categories={data.map<CategoryListItem>((row) => ({
    id: row.id, name: row.name, slug: row.slug, status: row.publication_status === "published" ? "published" : "draft", displayOrder: row.display_order,
    projectCount: projectCounts.get(row.id) ?? 0,
    coverURL: row.thumbnail_media_id
      ? "/admin/media/file/still/" + row.thumbnail_media_id
      : resolveLocalMedia(row.thumbnail_local_path)?.url,
  }))} choices={choices} create={saveCategory.bind(null, null)} createOpen={params.create === "1"} editId={editId} editInitial={editor?.initial ?? null} editChoices={editor?.choices ?? choices} edit={editId ? saveCategory.bind(null, editId) : undefined} reorder={reorderCategories} remove={removeCategory} setStatus={setCategoryStatus} />;
}
