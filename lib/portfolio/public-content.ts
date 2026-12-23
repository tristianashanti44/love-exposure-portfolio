import { cacheLife, cacheTag } from "next/cache";
import { categoryTag, categoriesTag, homepageTag } from "./revalidation";
import { heroStill, mediaId, mediaMime, resolveLocalMedia } from "./media";
import type { CategoryView, HomeView, MediaView, ProjectView } from "./types";
import { createPublicSupabase } from "@/lib/supabase/public";
import { homepageDestination, projectDestination } from "./validation";

export const publicHomepageProjection =
  "hero_visible,title,description,hero_local_path,hero_media_id,hero_media_kind,hero_media_mime_type,hero_media_alt_text,works_visible,works_heading,cta_label,cta_url";

export const publicCategoriesProjection =
  "id,name,slug,description,project_url,display_order,thumbnail_local_path,thumbnail_media_id,thumbnail_media_kind,thumbnail_media_mime_type,thumbnail_media_alt_text,rollover_local_path,rollover_media_id,rollover_media_kind,rollover_media_mime_type,rollover_media_alt_text";

const publicCategoryDetailProjection = `${publicCategoriesProjection},background_local_path,background_media_id` as const;

export const publicProjectsProjection =
  "id,title,youtube_url,youtube_video_id,description,contribution,year,credits,display_order";

type PublicHomepageRow = {
  hero_visible: boolean;
  title: string;
  description: string | null;
  hero_local_path: string | null;
  hero_media_id: string | null;
  hero_media_kind: string | null;
  hero_media_mime_type: string | null;
  hero_media_alt_text: string | null;
  works_visible: boolean;
  works_heading: string;
  cta_label: string | null;
  cta_url: string | null;
};

export type PublishedCategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  project_url: string | null;
  display_order: number;
  thumbnail_local_path: string | null;
  thumbnail_media_id: string | null;
  thumbnail_media_kind: string | null;
  thumbnail_media_mime_type: string | null;
  thumbnail_media_alt_text: string | null;
  rollover_local_path: string | null;
  rollover_media_id: string | null;
  rollover_media_kind: string | null;
  rollover_media_mime_type: string | null;
  rollover_media_alt_text: string | null;
};

export type PublishedProjectRow = {
  id: string;
  title: string;
  youtube_url: string;
  youtube_video_id: string;
  description: string | null;
  contribution: string | null;
  year: number | null;
  credits: string | null;
  display_order: number;
};

type PublicSupabase = ReturnType<typeof createPublicSupabase>;

function readError(message: string, cause: unknown) {
  const error = new Error(message);
  if (cause instanceof Error) error.cause = cause;
  return error;
}

function mediaKind(kind: string | null, mimeType: string | null): MediaView["kind"] | null {
  if (mimeType !== null && !mediaMime.safeParse(mimeType).success) return null;
  if (kind === "gif" && mimeType !== null && mimeType !== "image/gif") return null;
  if (kind === "still" && mimeType === "image/gif") return null;
  if (kind === "gif" || kind === "still") return kind;
  if (mimeType === "image/gif") return "gif";
  return mediaMime.safeParse(mimeType).success && mimeType !== "image/gif" ? "still" : null;
}

function publicMedia(
  localPath: string | null,
  uploadId: string | null,
  kind: string | null,
  mimeType: string | null,
  altText: string | null,
  options: { required: true },
): MediaView;
function publicMedia(
  localPath: string | null,
  uploadId: string | null,
  kind: string | null,
  mimeType: string | null,
  altText: string | null,
  options?: { required?: false },
): MediaView | null;
function publicMedia(
  localPath: string | null,
  uploadId: string | null,
  kind: string | null,
  mimeType: string | null,
  altText: string | null,
  { required = false }: { required?: boolean } = {},
): MediaView | null {
  const unavailable = () => required ? {
    url: "",
    kind: "still" as const,
    alt: altText || "Image unavailable",
    missing: true,
  } : null;

  if (localPath && uploadId) return unavailable();

  if (localPath) {
    const local = resolveLocalMedia(localPath);
    return local ? { ...local, alt: altText ?? local.alt } : unavailable();
  }

  if (!uploadId || !mediaId.safeParse(uploadId).success) return unavailable();
  const resolvedKind = mediaKind(kind, mimeType);
  if (!resolvedKind) return unavailable();
  return {
    url: `/media/${resolvedKind}/${uploadId}`,
    kind: resolvedKind,
    alt: altText ?? "",
  };
}

function canonicalizeDestination(value: string | null, validator: typeof homepageDestination | typeof projectDestination) {
  if (!value || !validator.safeParse(value).success) return undefined;
  if (value.startsWith("/") && !value.startsWith("//")) {
    const url = new URL(value, "https://love-exposure.invalid");
    return `${url.pathname}${url.search}${url.hash}`;
  }
  return new URL(value).toString();
}

export function mapPublicCategory(row: PublishedCategoryRow): CategoryView {
  const cover = publicMedia(
    row.thumbnail_local_path,
    row.thumbnail_media_id,
    row.thumbnail_media_kind,
    row.thumbnail_media_mime_type,
    row.thumbnail_media_alt_text,
    { required: true },
  );

  return {
    name: row.name,
    slug: row.slug,
    cover,
    rollover: publicMedia(
      row.rollover_local_path,
      row.rollover_media_id,
      row.rollover_media_kind,
      row.rollover_media_mime_type,
      row.rollover_media_alt_text,
    ),
    projectUrl: canonicalizeDestination(row.project_url, projectDestination),
    description: row.description ?? undefined,
  };
}

export function mapPublicProject(row: PublishedProjectRow): ProjectView {
  return {
    id: row.id,
    title: row.title,
    youtubeUrl: row.youtube_url,
    youtubeVideoId: row.youtube_video_id,
    description: row.description ?? undefined,
    contribution: row.contribution ?? undefined,
    year: row.year ?? undefined,
    credits: row.credits ?? undefined,
    displayOrder: row.display_order,
  };
}

export function mapPublicHomepage(row: PublicHomepageRow, categories: CategoryView[]): HomeView {
  const backdrop = publicMedia(
    row.hero_local_path,
    row.hero_media_id,
    row.hero_media_kind,
    row.hero_media_mime_type,
    row.hero_media_alt_text,
  );
  const still = heroStill(backdrop);
  const ctaUrl = canonicalizeDestination(row.cta_url, homepageDestination);

  return {
    heroVisible: row.hero_visible,
    title: row.title,
    description: row.description ?? undefined,
    cta: row.cta_label && ctaUrl
      ? { label: row.cta_label, url: ctaUrl }
      : undefined,
    backdrop,
    backdropStill: still ? { ...still, alt: backdrop?.alt ?? still.alt } : null,
    worksVisible: row.works_visible,
    worksHeading: row.works_heading,
    categories,
  };
}

export async function readPublicHomepage(client: PublicSupabase): Promise<HomeView> {
  const homepage = client.from("public_homepage").select(publicHomepageProjection).maybeSingle();
  const categories = client.from("public_categories").select(publicCategoriesProjection)
    .order("display_order", { ascending: true });
  const [homepageResult, categoriesResult] = await Promise.all([homepage, categories]);

  if (homepageResult.error) throw readError("Unable to load the public homepage.", homepageResult.error);
  if (categoriesResult.error) throw readError("Unable to load the public categories.", categoriesResult.error);

  const row = homepageResult.data as PublicHomepageRow | null;
  if (!row) throw new Error("Unable to load the public homepage.");
  const visibleCategories = ((categoriesResult.data ?? []) as PublishedCategoryRow[])
    .map(mapPublicCategory);
  return mapPublicHomepage(row, visibleCategories);
}

export async function readPublicCategory(client: PublicSupabase, slug: string): Promise<CategoryView | null> {
  const detail = await client.from("public_categories")
    .select(publicCategoryDetailProjection)
    .eq("slug", slug)
    .maybeSingle();
  // Allow category pages to render while the optional background migration rolls out.
  const missingBackground = detail.error?.code === "42703" &&
    /\bpublic_categories\.background_(?:local_path|media_id)\b/.test(detail.error.message);
  const { data, error } = missingBackground
    ? await client.from("public_categories").select(publicCategoriesProjection).eq("slug", slug).maybeSingle()
    : detail;
  if (error) throw readError("Unable to load the public category.", error);
  if (!data || !data.id) return null;
  const [projectsResult, allCategoriesResult] = await Promise.all([
    client.from("projects")
      .select(publicProjectsProjection)
      .eq("category_id", data.id)
      .order("display_order")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
    client.from("public_categories")
      .select("name,slug")
      .order("display_order", { ascending: true }),
  ]);
  if (projectsResult.error) throw readError("Unable to load the public projects.", projectsResult.error);
  const allCategories = ((allCategoriesResult.data ?? []) as Array<{ name: string | null; slug: string | null }>)
    .filter((item): item is { name: string; slug: string } => Boolean(item.name && item.slug));
  const currentIndex = allCategories.findIndex((item) => item.slug === slug);
  const prev = currentIndex > 0 ? allCategories[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < allCategories.length - 1 ? allCategories[currentIndex + 1] : null;
  const background = publicMedia(detail.data?.background_local_path ?? null, detail.data?.background_media_id ?? null, "gif", "image/gif", "");
  return {
    ...mapPublicCategory(data as PublishedCategoryRow),
    background,
    projects: (projectsResult.data ?? []).map((project) => mapPublicProject(project as PublishedProjectRow)),
    navigation: { prev, next, all: allCategories },
  };
}

export async function readPublicProject(client: PublicSupabase, slug: string, projectId: string) {
  if (!mediaId.safeParse(projectId).success) return null;
  const { data: category, error: categoryError } = await client.from("public_categories")
    .select(publicCategoriesProjection)
    .eq("slug", slug)
    .maybeSingle();
  if (categoryError) throw readError("Unable to load the public category.", categoryError);
  if (!category || !category.id) return null;
  const [{ data: project, error: projectError }, { data: siblings }] = await Promise.all([
    client.from("projects")
      .select(publicProjectsProjection)
      .eq("id", projectId)
      .eq("category_id", category.id)
      .maybeSingle(),
    client.from("projects")
      .select("id,title")
      .eq("category_id", category.id)
      .order("display_order")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  ]);
  if (projectError) throw readError("Unable to load the public project.", projectError);
  if (!project) return null;
  const siblingList = (siblings ?? []) as Array<{ id: string; title: string }>;
  const idx = siblingList.findIndex((item) => item.id === projectId);
  const prevProject = idx > 0 ? siblingList[idx - 1] : null;
  const nextProject = idx >= 0 && idx < siblingList.length - 1 ? siblingList[idx + 1] : null;
  return {
    category: mapPublicCategory(category as PublishedCategoryRow),
    project: mapPublicProject(project as PublishedProjectRow),
    prevProject,
    nextProject,
  };
}

async function cachedPublicHomepage() {
  "use cache";
  cacheLife("hours");
  cacheTag(homepageTag, categoriesTag);
  return readPublicHomepage(createPublicSupabase());
}

async function cachedPublicCategory(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(categoriesTag, categoryTag(slug));
  return readPublicCategory(createPublicSupabase(), slug);
}

async function cachedPublicProject(slug: string, projectId: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(categoriesTag, categoryTag(slug));
  return readPublicProject(createPublicSupabase(), slug, projectId);
}

export function getPublicHomepage() {
  return cachedPublicHomepage();
}

export function getPublicCategory(slug: string) {
  return cachedPublicCategory(slug);
}

export function getPublicProject(slug: string, projectId: string) {
  return cachedPublicProject(slug, projectId);
}
