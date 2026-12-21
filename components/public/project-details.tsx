import { YouTubePlayer } from "@/components/portfolio/youtube-player";
import Link from "next/link";
import type { ProjectView } from "@/lib/portfolio/types";

export function ProjectPageView({ project, categoryName, backHref }: {
  project: ProjectView;
  categoryName: string;
  backHref: string;
}) {
  return <main className="project-detail">
    <Link className="project-back" href={backHref}>Back to {categoryName}</Link>
    <ProjectDetails project={project} categoryName={categoryName} />
  </main>;
}

export function ProjectDetails({ project, categoryName }: { project: ProjectView; categoryName?: string }) {
  const Title = categoryName ? "h1" : "h2";
  const DetailHeading = categoryName ? "h2" : "h3";

  return (
    <article className="project-detail-grid">
      <div className="project-copy">
        {categoryName && <p className="project-kicker">{categoryName}</p>}
        <Title className="project-title">{project.title}</Title>
        {project.year && <p className="project-year">{project.year}</p>}
        {project.description && <p>{project.description}</p>}
        {project.contribution && <div><DetailHeading>Contribution / Role</DetailHeading><p>{project.contribution}</p></div>}
        {project.credits && <div><DetailHeading>Credits</DetailHeading><p>{project.credits}</p></div>}
      </div>
      <div className="project-video">
        <YouTubePlayer videoId={project.youtubeVideoId} title={project.title} />
        <a className="project-link" href={project.youtubeUrl} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>
      </div>
    </article>
  );
}
