## Workflow

Use the smallest complete solution. Reuse existing patterns and apply relevant skills from `.agents/skills/` or the installed skill catalog. Use AutoSkills to find technology guidance.

For feature work, follow Superpowers with these overrides:

- **Brainstorming:** Inspect the relevant project context first. Batch meaningful open questions, number them sequentially, and offer A–D choices where useful. Recommend an answer with a short reason and allow custom answers. Review answers together and batch any follow-ups, continuing the numbering.
- **Design:** Present viable approaches together with trade-offs and a recommendation. Get approval of the approach, then present the complete design for approval. Write and review the design document and get it approved before planning.
- **Planning:** Read the approved design and relevant code. Map every approved requirement to an implementation task and verification method. Include a short Relevant Skills section. Get plan approval before implementation.
- **Acceptance:** Run `acceptance-verify` once after significant implementation. Reuse valid evidence and produce a short Markdown guide with steps, expected results, verification status, and any remaining manual checks. Use proportionate checks for trivial changes.

## Finding Code

Use CodeGraph for symbols, callers, dependencies, and impact. Use text search for literal strings and read the relevant source before editing. If CodeGraph is unavailable, report it and use local inspection. Ask before initializing or changing its index.

## Project Conventions

- Use `pnpm`, prefer `@/` imports, and default to Server Components. Use Client Components for interactivity or browser APIs.
<!-- Supabase-specific guidance does not apply to this project: - Reuse Supabase helpers and enforce access on the server and in the database where applicable. Keep paired migrations in `supabase/migrations/` and `database/sql/` identical. Review data preservation and RLS before applying migrations. -->
- Reuse existing UI, validation, and feedback patterns. Preserve responsiveness and accessibility, and handle loading, error, and empty states where applicable.
- Before UI changes, read the relevant section and skill routing table in `DESIGN.md` and inspect the closest existing screen.

## Verification and Reporting

- Run focused checks appropriate to each change.
- Before UI changes, read the relevant section and skill routing table in DESIGN.md and inspect the closest existing screen.
- Use Playwright for repeatable browser assertions and Agent Browser for exploratory checks. Use authorized API or database checks when browser evidence is insufficient. Use controlled accounts and test data.
- Fix confirmed issues within scope and rerun affected checks. Report what changed, what passed or failed, and what remains unverified. Base release readiness on verified requirements.
- Protect secrets and sensitive user data. Get authorization before committing, pushing, deploying, or modifying production services.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
