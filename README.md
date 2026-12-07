# CostLean AI Official Web Portal (`costlean-web`)

Deterministic AI & Cloud Cost Audit Platform, Enterprise Tokenomics Framework, Bilingual (`EN` / `ZH`) Editorial Playbooks, and Git-backed `/admin` Content Studio built with Astro 5 for Cloudflare Pages.

- Production Portal: `https://costlean.com`
- Cost Governance Workspace: `https://app.costlean.com`
- Contact: `costleanai@gmail.com`

## Core Routes

- `/` & `/zh/` — Bilingual executive portal covering the Four Laws of Enterprise Tokenomics, Activity-Based Costing (`ABC`) four-stage P&L attribution, corrected `CPCVO` unit economics, and the `CostLean CLEAR™` governance control plane.
- `/scanner/` & `/zh/scanner/` — Browser-local (`0 Bytes Uploaded`) RFC 4180 CSV and JSONL billing auditor separating observed invoice facts, verifiable repricing deltas, and candidate optimization leads.
- `/blog/` & `/zh/blog/` — Bilingual (`EN` + `ZH`) magazine-style editorial playbooks on `CPCVO`, dual-tower conformal LLM routing, AWS VPC network boundaries, `CostLean CLEAR™`, OpenAI-compatible cost governance gateways, and multi-agent engineering labs.
- `/admin/` — Static **Sveltia CMS** editorial studio bound to `pinkandy77/costlean-web` (`main`) with Pull Request `editorial_workflow`, side-by-side bilingual (`en` / `zh`) editing, and drag-and-drop media uploads to `public/images/blog/`.
- `/llms.txt`, `/rss.xml`, `/sitemap-index.xml` — Machine-readable AI index, RSS 2.0 feed, and XML sitemaps filtered dynamically through `src/lib/blog.ts -> getPublishedPosts()`.

## Editorial Blog & `/admin` CMS Architecture

1. **Single Source of Truth (`src/content.config.ts` + `src/lib/blog.ts`)**:
   - All articles live in `src/content/blog/en/*.mdx` and `src/content/blog/zh/*.mdx` as pure Markdown with structured YAML frontmatter (zero inline JSX imports or component tags).
   - `getPublishedPosts(lang)` enforces `!data.draft && new Date(data.publishAt || data.pubDate) <= new Date()`.
   - Conditional `hreflang`: `altLangPath` is emitted to `BaseLayout` **only** when the paired `translationKey` counterpart exists on disk and passes publication gates (preventing `hreflang` `404` links on single-locale releases).
2. **3-Step GitHub OAuth Worker Deployment (`cloudflare-oauth-worker/`)**:
   - **Step 1**: Create a GitHub OAuth App (`Homepage URL`: `https://costlean.com/admin/`, `Authorization callback URL`: `https://costlean-cms-oauth.<your-subdomain>.workers.dev/callback`).
   - **Step 2**: Run `cd cloudflare-oauth-worker`, set `npx wrangler secret put GITHUB_CLIENT_ID` and `npx wrangler secret put GITHUB_CLIENT_SECRET`, and deploy with `npx wrangler deploy`.
   - **Step 3**: Confirm `backend.base_url` in `public/admin/config.yml` points to your deployed `*.workers.dev` endpoint and push to `main`. See `cloudflare-oauth-worker/README.md` for full details.
3. **Automated Prebuild Gatekeeper (`scripts/verify-content.mjs`)**:
   - Hooked automatically via `"prebuild": "node scripts/verify-content.mjs"` before every `npm run build`.
   - Validates frontmatter required fields, date parsing, `ogImage` existence, bidirectional `translationKey` consistency, pure-Markdown hygiene (blocking inline JSX imports), Zero-Doxxing compliance rules, and `0` Emoji enforcement.

## Local Development & Verification

```bash
npm install
npm run prebuild
npm run build
npm run dev
```

## Cloudflare Pages Deployment Settings

- Production branch: `main`
- Build command: `npm run build` (automatically runs `prebuild` content verification first)
- Build output directory: `dist`
- Node.js version: `20` or `22`
