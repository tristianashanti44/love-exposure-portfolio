import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { CategoryBackground } from '@/components/public/category-background';
import { MediaImage } from '@/components/public/media-image';
import { ProjectDetails } from '@/components/public/project-details';
import { getPublicCategory } from '@/lib/portfolio/public-content';

export default async function Category({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await connection();
  const category = await getPublicCategory(slug);
  if (!category) notFound();
  const projects = category.projects ?? [];
  if (projects.length) {
    return (
      <>
      {category.background && <CategoryBackground key={category.background.url} media={category.background} />}
      <main className="project-detail category-projects">
        <h1 className="category-projects-title">{category.name}</h1>
        {category.description && <p className="category-projects-description">{category.description}</p>}
        {projects.map((project) => <ProjectDetails key={project.id} project={project} />)}
      </main>
      </>
    );
  }
  return (
    <>
    {category.background && <CategoryBackground key={category.background.url} media={category.background} />}
    <main className="detail">
      <h1>{category.name}</h1>
      <div className="detail-cover"><MediaImage key={category.cover.url} media={category.cover} /></div>
      {category.description && <p>{category.description}</p>}
      {category.projectUrl && <a className="project-link" href={category.projectUrl}>View Projects</a>}
    </main>
    </>
  );
}
