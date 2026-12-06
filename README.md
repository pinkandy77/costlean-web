# CostLean AI Official Web Portal (costlean-web)

Enterprise Token Economics, Zero-Upload Counterfactual Spend Scanner, and Bilingual (EN / ZH) FinOps & Multi-Agent Engineering Playbooks built with Astro 5 for Cloudflare Pages.

- Production Portal: https://costlean.com
- Agentic Workbench: https://app.costlean.com
- Legal Entity: CostLean AI Limited (Hong Kong)

## Key Routes

- `/` & `/zh/` — Bilingual executive brand portal, interactive P&L savings calculator, 1+5 full-value-chain FinOps matrix, and CostLean CLEAR™ governance framework
- `/scanner/` & `/zh/scanner/` — 100% browser-local (0 Bytes Uploaded) counterfactual log replay scanner for OpenAI/Anthropic/OpenRouter CSVs, Orca/OpenCode JSONL logs, AWS Cost Explorer NAT Gateway bills, and SaaS spend
- `/blog/` & `/zh/blog/` — 12 bilingual (6 EN + 6 ZH) MDX engineering and executive playbooks with AI-ready Markdown export
- `/llms.txt`, `/rss.xml`, `/sitemap-index.xml` — Machine-readable GEO index, RSS 2.0 feed, and XML sitemaps

## Local Development & Build

```bash
npm install
npm run dev
npm run build
```

## Cloudflare Pages Deployment Settings

- Production branch: `main`
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js version: `20` or `22`
