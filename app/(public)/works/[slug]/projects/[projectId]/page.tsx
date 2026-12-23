import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProjectPageView } from "@/components/public/project-details";
import { getPublicProject } from "@/lib/portfolio/public-content";

export default async function Project({ params }: { params: Promise<{ slug: string; projectId: string }> }) {
  const { slug, projectId } = await params;
  await connection();
  const content = await getPublicProject(slug, projectId);
  if (!content) notFound();
  const { category, project, prevProject, nextProject } = content;
  return (
    <ProjectPageView
      project={project}
      categoryName={category.name}
      backHref={`/works/${category.slug}`}
      categorySlug={category.slug}
      prevProject={prevProject}
      nextProject={nextProject}
    />
  );
}
