import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { CategoryBackground } from '@/components/public/category-background';
import { MediaImage } from '@/components/public/media-image';
import { ProjectDetails } from '@/components/public/project-details';
import { getPublicCategory } from '@/lib/portfolio/public-content';
import type { CategoryNavLink } from '@/lib/portfolio/types';

const PEN_LOOP_PATH =
  'M12,24 C6,9 48,2 86,5 C115,8 119,25 103,33 C82,41 24,38 9,29 C3,25 9,13 30,9';

const ACTION_LOOP_PATH =
  'M8,13 C14,4 72,3 152,6 C181,7 186,20 181,35 C176,44 106,45 28,42 C7,41 4,26 8,13 Z';

function CategoryNavigation({
  currentSlug,
  navigation,
}: {
  currentSlug: string;
  navigation?: { prev: CategoryNavLink | null; next: CategoryNavLink | null; all: CategoryNavLink[] };
}) {
  if (!navigation || navigation.all.length <= 1) return null;
  const { prev, next, all } = navigation;
  return (
    <nav className="category-pager" aria-label="Browse categories">
      {(prev || next) && (
        <div className="category-pager-edges">
          {prev ? (
            <Link className="category-pager-link" href={`/works/${prev.slug}`}>
              <span aria-hidden="true">←</span> Previous: {prev.name}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link className="category-pager-link category-pager-next" href={`/works/${next.slug}`}>
              Next: {next.name} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      )}
      <div className="category-pager-list">
        {all.map((item) => (
          <Link
            key={item.slug}
            href={`/works/${item.slug}`}
            className="category-pill"
            aria-current={item.slug === currentSlug ? 'page' : undefined}
          >
            <span>{item.name}</span>
            <svg className="ink-loop" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
              <path d={PEN_LOOP_PATH} />
            </svg>
          </Link>
        ))}
      </div>
    </nav>
  );
}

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
          <div className="category-header-wrap">
            <h1 className="category-projects-title">{category.name}</h1>
            <svg className="hand-section-underline hand-section-underline-center" viewBox="0 0 180 14" fill="none" aria-hidden="true">
              <path
                d="M3 9 C42 4, 118 11, 175 5"
                stroke="rgba(251,243,230,0.82)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          {category.description && <p className="category-projects-description">{category.description}</p>}
          {projects.length > 1 && (
            <nav className="category-project-nav" aria-label="Projects in this category">
              {projects.map((project) => (
                <a key={project.id} className="category-pill" href={`#project-${project.id}`}>
                  <span>{project.title}</span>
                  <svg className="ink-loop" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
                    <path d={PEN_LOOP_PATH} />
                  </svg>
                </a>
              ))}
            </nav>
          )}
          {projects.map((project) => (
            <ProjectDetails key={project.id} id={`project-${project.id}`} project={project} />
          ))}
          <CategoryNavigation currentSlug={category.slug} navigation={category.navigation} />
        </main>
      </>
    );
  }
  return (
    <>
      {category.background && <CategoryBackground key={category.background.url} media={category.background} />}
      <main className="detail">
        <div className="category-header-wrap">
          <h1>{category.name}</h1>
          <svg className="hand-section-underline hand-section-underline-center" viewBox="0 0 180 14" fill="none" aria-hidden="true">
            <path
              d="M3 9 C42 4, 118 11, 175 5"
              stroke="rgba(251,243,230,0.82)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <div className="media-print-frame">
          <div className="detail-cover"><MediaImage key={category.cover.url} media={category.cover} /></div>
        </div>
        {category.description && <p>{category.description}</p>}
        {category.projectUrl && (
          <a className="project-link" href={category.projectUrl}>
            <span>View Projects</span>
            <svg className="ink-loop-btn" viewBox="0 0 190 48" preserveAspectRatio="none" aria-hidden="true">
              <path d={ACTION_LOOP_PATH} />
            </svg>
          </a>
        )}
        <CategoryNavigation currentSlug={category.slug} navigation={category.navigation} />
      </main>
    </>
  );
}
