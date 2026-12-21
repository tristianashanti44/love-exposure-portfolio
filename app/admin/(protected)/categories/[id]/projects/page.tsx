import { notFound } from "next/navigation";
import { ProjectList, type ProjectListItem } from "@/components/admin/project-list";
import { requireAdmin } from "@/lib/admin/auth";
import { getProjectEditor, removeProject, saveProject } from "@/lib/admin/projects";
import { mediaId } from "@/lib/portfolio/media";

export default async function Projects({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  if (!mediaId.safeParse(id).success) notFound();
  const query = await searchParams;
  const editId = typeof query.edit === "string" ? query.edit : null;
  const { client } = await requireAdmin();
  const [{ data: category, error: categoryError }, { data: rows, error: projectError }] = await Promise.all([
    client.from("categories").select("id,name,slug").eq("id", id).maybeSingle(),
    client.from("projects").select("id,title,youtube_url,youtube_video_id,description,contribution,year,credits,display_order,publication_status,created_at").eq("category_id", id).order("display_order").order("created_at").order("id"),
  ]);
  if (categoryError || projectError) throw new Error("Could not load the projects.");
  if (!category) notFound();
  const editor = editId ? await getProjectEditor(id, editId) : null;
  if (editId && !editor) notFound();
  const projects = (rows ?? []).map<ProjectListItem>((row) => ({
    id: row.id,
    title: row.title,
    youtubeUrl: row.youtube_url,
    youtubeVideoId: row.youtube_video_id,
    description: row.description ?? "",
    contribution: row.contribution ?? "",
    year: row.year,
    credits: row.credits ?? "",
    displayOrder: row.display_order,
    status: row.publication_status === "published" ? "published" : "draft",
  }));
  const nextOrder = projects.reduce((highest, project) => Math.max(highest, project.displayOrder), -1) + 1;
  return <ProjectList category={category} projects={projects} createOpen={query.create === "1"} editId={editId} editInitial={editor?.initial ?? null} create={saveProject.bind(null, id, null)} edit={editId ? saveProject.bind(null, id, editId) : undefined} remove={removeProject.bind(null, id)} nextOrder={nextOrder} />;
}
