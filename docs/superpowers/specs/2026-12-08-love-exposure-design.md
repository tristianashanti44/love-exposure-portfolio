# Love Exposure initial full-stack design

**Status:** Written for review following approval of the in-chat design.

## Intent and scope

Give Tristian Banguilan, also known as Ashanti, a responsive portfolio that carries forward the current Love Exposure identity. Give the first administrator a private CMS for editing the homepage, organizing categories, and managing media. A saved change to visible content should reach the public site without a new deployment.

Use the existing Next.js repository, installed Next.js version, pnpm setup, and Supabase project. The milestone includes the public homepage and published category pages, admin authentication, CMS screens, schema, and file storage. Individual project management, CMS editors for the other public pages, inquiries, analytics, activity logs, and deployment are later work.

## Approaches reviewed

| Decision | Approved approach | Other approaches considered |
| --- | --- | --- |
| Homepage | Lead with the reference masthead cutout and Love Exposure title, with the goldfish behind the composition. This preserves the most recognizable parts of the reference. | A fish-led composition would simplify the opening. A gallery-led composition would bring the first covers into view sooner. |
| Category links | Give each published category a stable local URL and an optional link to its work on the reference portfolio. | Direct gallery links would shorten the trip to the work and defer local category pages. |
| Sidebar | Open the verified Works, About, and Contact destinations. Keep Process, Gear, and Workspace visible with an unavailable state. | Availability pages would give every entry a destination at the cost of another click for visitors. |
| Supabase | Rehearse and verify against a local stack, then review the existing hosted project before applying approved changes. | Testing directly on a hosted development environment would require confirming the target and obtaining authorization earlier. |

## Public experience

The desktop shell has a persistent sidebar with Works, About, Process, Gear, Workspace, and Contact. The main content uses Helvetica, white text, and the brand red `#be1c24`. The opening composition uses the original masthead cutout and `GoldFishGIF.gif`. Keep the hero compact enough that Works starts near the opening view. The desktop and mobile visual review settles exact scale, crop, spacing, and motion before the existing `DESIGN.md` is finalized.

The mobile Menu button opens a full-screen panel with the same entries. It has a visible focus state, keeps focus inside while open, closes on Escape or navigation, and restores focus to the trigger on dismissal. Works targets the homepage Works section while visible and the homepage when the section is hidden. About and Contact both open the reference site's [About and contact page](https://ashantilovexposure.myportfolio.com/contact). The unavailable entries communicate their status and have no dead destination.

The Works gallery uses three columns on wide screens, two at intermediate widths, and one on phones. Each cover and caption form one link with a visible keyboard focus state. A pointer can reveal the optional GIF within the same frame. Touch activates the category link on the first tap. GSAP and `@gsap/react` handle scoped entrance, reveal, and menu transitions with cleanup on unmount. Load rollover GIFs on pointer intent. Provide a pause control for the animated hero. Reduced motion uses the original goldfish's still frame, static covers, and immediate navigation transitions.

Each published category has a local `/works/[slug]` page with its saved name, still cover, and description when supplied. **View Projects** appears when the administrator saves a syntactically valid HTTPS destination. The initial destinations use the paths verified on the reference portfolio. Saving validates the URL locally. Draft, deleted, and unknown categories return 404. A slug change retires the former URL. The public shell provides meaningful loading, empty, missing-media, and error states, and fetch failures remain distinguishable from an empty gallery.

### Initial content

Use the supplied assets for the visual exploration. Enter the initial categories through the CMS during local acceptance. The production gallery reads Supabase as its source of category data. Paths below are relative to `public/portfolio-assets/`, with the current on-disk spelling.

| Order | Category | Still | Hover GIF | Reference path |
| ---: | --- | --- | --- | --- |
| 1 | Music Videos | `musicVideosThumbnail.jpg` | `musicVideosHover.gif` | `/music-videos` |
| 2 | Films | `FilmsThumbNail.jpg` | `FilmsHover.gif` | `/films-1` |
| 3 | Side Projects / Camcorder | `SideProjectsThumbnail.jpg` | `SideProjectsHover.gif` | `/side-projects` |
| 4 | Brands | `brandsThumbnail.png` | `BrandsHover.gif` | `/brands` |
| 5 | Commissions | `ComissionsThumbnail.jpg` | `ComissionsHover.gif` | `/commissions` |
| 6 | Content Creators | `ContentCreatorsThumbnail.png` | `ContentCreatorsHobver.gif` | `/content-creators` |
| 7 | Internship | `InternshipThumbnail.png` | Empty | `/internship` |

Use `Logo.png` for the masthead cutout in the exploration. The companion copy and the Internship rollover still stay in the asset collection. The picker can offer suitable distinct stills for other slots. Verify the filenames again before generating the manifest.

## CMS experience

Use a neutral light interface with restrained red accents. Scope its components and styling to the admin shell. Use shadcn/ui and Radix primitives as needed, Lucide icons, React Hook Form and Zod for forms, and Sonner for status feedback. The shell has a desktop sidebar, a mobile drawer, breadcrumbs, an account menu, **View Website**, and **Sign Out**. Labels use editorial language such as **Page URL**, **Display order**, **Publication status**, and **Media file**.

| Route | Design |
| --- | --- |
| `/admin/login` | Email and password sign-in. Validate the active administrator profile before entering the protected CMS. Unauthenticated reads redirect to sign-in. Ineligible accounts receive a clear access message. |
| `/admin/dashboard` | Real total, published, and draft category counts and an available upload count. Provide **Edit Homepage**, **Add Category**, and **Open Media Library** actions. |
| `/admin/homepage` | Hero title, description, media, optional CTA label and URL, hero visibility, Works heading, and Works visibility. Include media previews, **Preview Homepage**, and **Save Changes**. |
| `/admin/categories` | Search by name and filter by publication status. Show cover, name, Page URL, status, and actions. Provide keyboard-operable ordering on the full list. |
| Category create and edit pages | Edit category fields, choose and preview still and GIF media, and set publication status. |
| `/admin/media` | Browse Existing Assets and Uploads. Select or drop a file to upload, view status, preview, edit upload alt text, and request removal. |
| `/admin/settings` | View the signed-in account and administrator profile. The project owner manages provisioning and access in Supabase. |

### Homepage editing

**Save Changes** applies the new values to visible sections immediately. The singleton row retains the values of hidden sections for later reuse. The preview uses current form values, including hidden sections and unsaved edits, inside the authenticated editor with the same homepage presentation components. A dirty form warns when leaving. A failed save keeps entered values and shows actionable field errors or a retryable message. CTA labels and URLs are supplied together. Validate same-site relative destinations and HTTPS external destinations, and reject unsafe schemes.

The masthead cutout is part of the public layout. The **Hero media** field controls the backdrop and starts with the original goldfish GIF. Replacing it changes the backdrop. Clearing it reveals the red canvas behind the cutout and title. The pause and reduced-motion behaviors apply to the backdrop when it animates. Use the original goldfish still when applicable and the red canvas for an animated replacement without a still. Initialize the homepage title as Love Exposure and the Works heading as Works. Description and CTA start empty.

### Category editing

Suggest a lowercase, hyphenated slug from the name until the administrator edits it manually. Check slug format and enforce uniqueness in PostgreSQL. Drafts can be saved before a thumbnail is selected. Publishing requires a name, valid unique slug, and a valid still thumbnail. The optional rollover accepts GIF only. Warn before saving a slug change on a published category. Preserve the current media selection until a replacement or explicit clear is saved.

Append new categories to the existing order. **Move Up** and **Move Down** persist positions in a single transaction on the full list. Resolve display order deterministically and keep the public result consistent with the CMS. Confirmation explains that deleting a category removes its public route. Media deletion is a separate library action. Future dependent records can restrict category deletion.

## Supabase and application architecture

Keep the root `app/` layout. Use a public route group with its own shell and separate login and protected admin layouts. Server Components render data by default. Client Components handle navigation and menu interaction, motion, editor state, previews, and uploads. Keep clients, authorization, validation, content operations, and media resolution out of page components.

Use the configured Supabase project URL and publishable key. A browser client handles session-backed uploads. A server client reads the current session for admin requests, and a separate anonymous client serves public content. Next.js Proxy refreshes admin session cookies and forwards the SSR cache-control headers. Protected reads, mutations, previews, and upload operations check the active administrator profile on the server. Admin admission depends on verified identity and the database allowlist. The owner creates the first Auth account manually, associates it with `admin_profiles`, and disables public signup during approved setup. Keep account credentials outside the repository and feature documents.

| Table | Data and invariants |
| --- | --- |
| `admin_profiles` | Auth user ID, display name, active state, and timestamps. Membership is maintained by the project owner. |
| `homepage_settings` | One database-enforced row. Hero and Works fields, visibility flags, media reference, optional CTA pair, and update timestamp. Public readers receive a projection of visible fields. |
| `categories` | Name, unique slug, optional description and HTTPS project destination, typed thumbnail and rollover references, display position, publication status, and timestamps. Index published ordering and media references as needed. |
| `media_assets` | Filename, bucket and object path, MIME type, byte size, dimensions when available, alt text, creation time, and upload or cleanup state. Only validated, available uploads can be attached to content. |

Each media slot accepts a curated local path or an uploaded-media foreign key. Enforce source consistency and valid upload references. Public data includes visible sections and published categories. Admin management data requires an active profile. Protect every table with RLS and explicit grants. Allowlist membership is protected from app users, including administrators. Keep privileged helpers in an unexposed schema with a fixed `search_path` and narrowly granted execution. Verify policy behavior for anonymous, signed-in non-admin, inactive admin, and active admin requests.

### Storage and file lifecycle

Curate a manifest from the supplied repository files using their actual paths, friendly labels, and media types. The manifest is validated when a local asset is saved. Existing files stay on disk, and the duplicate masthead is represented once in the picker.

Use private upload buckets for still images and GIFs. Accept JPEG, PNG, WebP, and GIF with a 10 MiB per-file limit in both the app and Storage. Upload bytes directly to Storage under the active administrator's session using a unique object path. Validate the stored content before making its record available, and read dimensions when available. The CMS gives explicit progress or status, success, and actionable failure feedback. Keep bucket names, object paths, and raw database errors out of the visible interface.

Gate anonymous downloads through Storage RLS by download operation and current published references. The public app delivers each eligible file through an application media URL using an anonymous request, with the stored file type and publication checked on fresh requests. Admin previews use the authorized request. All repository assets under `public/` are directly accessible. Published content controls where they appear in the portfolio.

Replacement saves a new reference and leaves cleanup to a separate explicit library action. Deletion starts by reserving an unreferenced upload for cleanup so concurrent edits cannot attach it. Check references across published and draft categories, and across visible and hidden homepage settings. A failed removal remains visible for retry. Use the same recovery for an incomplete upload that leaves a Storage object. Only authorized administrators can perform these Storage operations.

### Publishing and caching

Retain the installed Next.js Cache Components configuration. Cache anonymous published homepage and category reads under content-specific tags. Keep admin queries and previews request-scoped. Serialize only the fields each public screen needs. Complete the authorized database mutation before invalidating the homepage and affected category data and routes. Category creation and slug changes must work at request time after a save. Keep failed requests distinguishable from intentionally empty content.

## Acceptance and rollout boundaries

| Area | Acceptance evidence |
| --- | --- |
| Visual review | Review the local desktop and mobile homepage exploration using actual assets. Confirm card crops, navigation, keyboard focus, touch behavior, GIF pause, and reduced motion. Finalize the visual design system after approval of that exploration. |
| Public behavior | Verify visible and hidden sections, saved category order, published-only gallery and detail data, local and uploaded media, updated and retired URLs, and distinguishable empty and failed requests. |
| CMS workflow | Verify admin sign-in and sign-out, real dashboard counts, preview and explicit save, unsaved-change warnings, category CRUD, filter and search, duplicate slugs, publish and unpublish, accessible ordering, upload failures, replacement, safe removal, and retry. |
| Authorization | Exercise routes, database grants and RLS, and Storage directly as anonymous, non-admin, inactive admin, and active admin. Check denied self-provisioning, hidden fields and media, draft files, and shared-cache isolation. Inspect client output for privileged credentials. |
| Application checks | Run TypeScript, lint, production build, and targeted Playwright journeys. Run acceptance verification and record results, expected behavior, and outstanding manual checks. |

Version additive SQL migrations under `supabase/migrations/`. Rehearse locally, including the full administrator-to-public-content workflow with controlled accounts. Local acceptance is the implementation checkpoint. Connecting the finished CMS to the existing hosted project is a later, separately authorized rollout checkpoint for this milestone. Before hosted changes, obtain privileged read access to confirm the current schema, grants, policies, buckets, and Auth settings. After authorization and review of that inventory, apply the additive setup, have the owner provision the first Auth user and confirm signup is disabled, and enter the seven launch categories through the CMS on the approved backend. Hosting and deployment remain a later phase.

The feature spec is the current review artifact. Implementation planning follows its approval. The plan includes a homepage visual checkpoint before continuing beyond the exploration. The repository's `DESIGN.md` follows that checkpoint.
