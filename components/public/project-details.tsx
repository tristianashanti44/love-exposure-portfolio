import { YouTubePlayer } from "@/components/portfolio/youtube-player";
import Link from "next/link";
import type { ProjectView } from "@/lib/portfolio/types";

type ProjectSibling = { id: string; title: string };

const ACTION_LOOP_PATH =
  "M8,13 C14,4 72,3 152,6 C181,7 186,20 181,35 C176,44 106,45 28,42 C7,41 4,26 8,13 Z";

export function ProjectPageView({ project, categoryName, backHref, categorySlug, prevProject, nextProject }: {
  project: ProjectView;
  categoryName: string;
  backHref: string;
  categorySlug?: string;
  prevProject?: ProjectSibling | null;
  nextProject?: ProjectSibling | null;
}) {
  return (
    <main className="project-detail">
      <Link className="project-back" href={backHref}>← Back to {categoryName}</Link>
      <ProjectDetails project={project} categoryName={categoryName} />
      {categorySlug && (prevProject || nextProject) && (
        <nav className="category-pager" aria-label="Projects navigation">
          <div className="category-pager-edges">
            {prevProject ? (
              <Link className="category-pager-link" href={`/works/${categorySlug}/projects/${prevProject.id}`}>
                <span aria-hidden="true">←</span> Previous: {prevProject.title}
              </Link>
            ) : <span />}
            {nextProject && (
              <Link className="category-pager-link category-pager-next" href={`/works/${categorySlug}/projects/${nextProject.id}`}>
                Next: {nextProject.title} <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </main>
  );
}

export function ProjectDetails({ project, categoryName, id }: { project: ProjectView; categoryName?: string; id?: string }) {
  const Title = categoryName ? "h1" : "h2";
  const DetailHeading = categoryName ? "h2" : "h3";

  return (
    <article id={id} className="project-detail-grid">
      <div className="project-copy">
        {categoryName && <p className="project-kicker">{categoryName}</p>}
        <Title className="project-title">{project.title}</Title>
        {project.year && <p className="project-year">{project.year}</p>}
        {project.description && <p>{project.description}</p>}
        {project.contribution && <div><DetailHeading>Contribution / Role</DetailHeading><p>{project.contribution}</p></div>}
        {project.credits && <div><DetailHeading>Credits</DetailHeading><p>{project.credits}</p></div>}
      </div>
      <div className="project-video">
        <div className="media-print-frame">
          <YouTubePlayer videoId={project.youtubeVideoId} title={project.title} />
        </div>
        <a className="project-link" href={project.youtubeUrl} target="_blank" rel="noopener noreferrer">
          <span>Watch on YouTube</span>
          <svg className="ink-loop-btn" viewBox="0 0 190 48" preserveAspectRatio="none" aria-hidden="true">
            <path d={ACTION_LOOP_PATH} />
          </svg>
        </a>
      </div>
    </article>
  );
}
