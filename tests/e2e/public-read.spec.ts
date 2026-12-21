import { expect, test } from "@playwright/test";
import { createPublicSupabase } from "../../lib/supabase/public";
import {
  publicHomepageProjection,
  publicCategoriesProjection,
  mapPublicCategory,
  readPublicCategory,
  readPublicHomepage,
} from "../../lib/portfolio/public-content";

const heroMediaId = "11111111-1111-4111-8111-111111111111";
const rolloverMediaId = "22222222-2222-4222-8222-222222222222";

function fakeClient(results: Record<string, unknown>, calls: string[]) {
  return {
    from(table: string) {
      calls.push(`from:${table}`);
      const result = results[table];
      const builder = {
        select(columns: string) {
          calls.push(`select:${table}:${columns}`);
          return builder;
        },
        order(column: string, options: { ascending: boolean }) {
          calls.push(`order:${table}:${column}:${options.ascending}`);
          return Promise.resolve(result);
        },
        eq(column: string, value: string) {
          calls.push(`eq:${table}:${column}:${value}`);
          return builder;
        },
        maybeSingle() {
          calls.push(`maybeSingle:${table}`);
          return Promise.resolve(result);
        },
      };
      return builder;
    },
  } as unknown as ReturnType<typeof createPublicSupabase>;
}

test("public reads use the narrow projections and map local and uploaded media", async () => {
  const calls: string[] = [];
  const content = await readPublicHomepage(fakeClient({
    public_homepage: {
      data: {
        hero_visible: true,
        title: "Published title",
        description: "Visible description",
        hero_local_path: null,
        hero_media_id: heroMediaId,
        hero_media_kind: "gif",
        hero_media_mime_type: "image/gif",
        hero_media_alt_text: "Moving goldfish",
        works_visible: true,
        works_heading: "Selected works",
        cta_label: "Watch more",
        cta_url: "https://example.com/work",
      },
      error: null,
    },
    public_categories: {
      data: [{
        id: "33333333-3333-4333-8333-333333333333",
        name: "Music Videos",
        slug: "music-videos",
        description: "Published category",
        project_url: "https://example.com/music-videos",
        display_order: 1,
        thumbnail_local_path: "/portfolio-assets/musicVideosThumbnail.jpg",
        thumbnail_media_id: null,
        thumbnail_media_kind: null,
        thumbnail_media_mime_type: null,
        thumbnail_media_alt_text: "Music Videos cover",
        rollover_local_path: null,
        rollover_media_id: rolloverMediaId,
        rollover_media_kind: "gif",
        rollover_media_mime_type: "image/gif",
        rollover_media_alt_text: "Music Videos preview",
      }],
      error: null,
    },
  }, calls));

  expect(calls).toEqual([
    "from:public_homepage",
    `select:public_homepage:${publicHomepageProjection}`,
    "maybeSingle:public_homepage",
    "from:public_categories",
    `select:public_categories:${publicCategoriesProjection}`,
    "order:public_categories:display_order:true",
  ]);
  expect(content).toMatchObject({
    heroVisible: true,
    title: "Published title",
    description: "Visible description",
    backdrop: {
      url: `/media/gif/${heroMediaId}`,
      kind: "gif",
      alt: "Moving goldfish",
    },
    worksVisible: true,
    worksHeading: "Selected works",
    cta: { label: "Watch more", url: "https://example.com/work" },
    categories: [{
      name: "Music Videos",
      slug: "music-videos",
      cover: {
        url: "/portfolio-assets/musicVideosThumbnail.jpg",
        kind: "still",
        alt: "Music Videos cover",
      },
      rollover: {
        url: `/media/gif/${rolloverMediaId}`,
        kind: "gif",
        alt: "Music Videos preview",
      },
    }],
  });
});

test("published categories keep an explicit no-request missing-media state and safe destinations", () => {
  const category = mapPublicCategory({
    id: "33333333-3333-4333-8333-333333333333",
    name: "Missing cover",
    slug: "missing-cover",
    description: null,
    project_url: "https://example.com",
    display_order: 1,
    thumbnail_local_path: "/portfolio-assets/not-in-manifest.jpg",
    thumbnail_media_id: null,
    thumbnail_media_kind: null,
    thumbnail_media_mime_type: null,
    thumbnail_media_alt_text: null,
    rollover_local_path: null,
    rollover_media_id: null,
    rollover_media_kind: null,
    rollover_media_mime_type: null,
    rollover_media_alt_text: null,
  });

  expect(category.cover).toMatchObject({ url: "", missing: true, alt: "Image unavailable" });
  expect(category.projectUrl).toBe("https://example.com/");
});

test("a missing or failed category read stays distinguishable for route handling", async () => {
  const missing = await readPublicCategory(fakeClient({
    public_categories: { data: null, error: null },
  }, []), "retired-slug");
  expect(missing).toBeNull();

  await expect(readPublicCategory(fakeClient({
    public_categories: { data: null, error: { message: "database unavailable" } },
  }, []), "music-videos")).rejects.toThrow("Unable to load the public category.");
});

test("category details remain available when background columns are missing", async () => {
  const projections: string[] = [];
  const row = {
    id: "33333333-3333-4333-8333-333333333333",
    name: "Music Videos", slug: "music-videos", description: null, project_url: null,
    display_order: 1, thumbnail_local_path: "/portfolio-assets/musicVideosThumbnail.jpg",
    thumbnail_media_id: null, thumbnail_media_kind: null, thumbnail_media_mime_type: null,
    thumbnail_media_alt_text: null, rollover_local_path: null, rollover_media_id: null,
    rollover_media_kind: null, rollover_media_mime_type: null, rollover_media_alt_text: null,
  };
  const client = {
    from(table: string) {
      if (table === "projects") {
        const projects = { select: () => projects, eq: () => projects, order: () => projects,
          then: (resolve: (value: unknown) => void) => resolve({ data: [], error: null }) };
        return projects;
      }
      let projection = "";
      const category = {
        select(columns: string) { projection = columns; projections.push(columns); return category; },
        eq: () => category,
        maybeSingle: () => Promise.resolve(projection.includes("background_local_path")
          ? { data: null, error: { code: "42703", message: "column public_categories.background_local_path does not exist" } }
          : { data: row, error: null }),
      };
      return category;
    },
  } as unknown as ReturnType<typeof createPublicSupabase>;

  const category = await readPublicCategory(client, "music-videos");
  expect(category).toMatchObject({ name: "Music Videos", background: null, projects: [] });
  expect(projections).toHaveLength(2);
  expect(projections[1]).toBe(publicCategoriesProjection);
});

test("an empty published category result is valid while a failed read is thrown", async () => {
  const emptyCalls: string[] = [];
  const empty = await readPublicHomepage(fakeClient({
    public_homepage: { data: {
      hero_visible: false,
      title: "Published title",
      description: null,
      hero_local_path: null,
      hero_media_id: null,
      hero_media_kind: null,
      hero_media_mime_type: null,
      hero_media_alt_text: null,
      works_visible: true,
      works_heading: "Works",
      cta_label: null,
      cta_url: null,
    }, error: null },
    public_categories: { data: [], error: null },
  }, emptyCalls));
  expect(empty.categories).toEqual([]);

  const failedCalls: string[] = [];
  await expect(readPublicHomepage(fakeClient({
    public_homepage: { data: null, error: { message: "database unavailable" } },
    public_categories: { data: [], error: null },
  }, failedCalls))).rejects.toThrow("Unable to load the public homepage.");
});
