import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE_CONFIG } from '../site.config';

interface NormalizedDocItem {
  slug: string;
  lang: 'en' | 'zh';
  title: string;
  description: string;
  category?: string;
  keyTakeaways?: string[];
  pubDate?: string;
}

function extractCleanSlug(rawId: string, translationSlug?: string): string {
  const source = translationSlug && translationSlug.trim().length > 0 ? translationSlug : rawId;
  return source
    .replace(/\\/g, '/')
    .replace(/^(en|zh)\//i, '')
    .replace(/\.(mdx|md)$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

export const GET: APIRoute = async () => {
  let enPosts: NormalizedDocItem[] = [];
  let zhPosts: NormalizedDocItem[] = [];

  try {
    const entries = await getCollection('blog');
    if (Array.isArray(entries) && entries.length > 0) {
      for (const rawEntry of entries as unknown as Array<{
        id: string;
        data: Record<string, unknown>;
      }>) {
        const data = rawEntry.data || {};
        const inferredLang: 'en' | 'zh' =
          data.lang === 'zh' || String(rawEntry.id).startsWith('zh/') ? 'zh' : 'en';
        const slug = extractCleanSlug(
          String(rawEntry.id),
          typeof data.translationSlug === 'string' ? data.translationSlug : undefined
        );
        const item: NormalizedDocItem = {
          slug,
          lang: inferredLang,
          title: String(data.title || slug),
          description: String(data.description || ''),
          category: typeof data.category === 'string' ? data.category : undefined,
          keyTakeaways: Array.isArray(data.keyTakeaways)
            ? data.keyTakeaways.map((x) => String(x))
            : undefined,
          pubDate: data.pubDate ? String(data.pubDate) : undefined,
        };
        if (inferredLang === 'zh') {
          zhPosts.push(item);
        } else {
          enPosts.push(item);
        }
      }
    }
  } catch {
    // Graceful fallback when content collection is empty or unavailable
  }

  if (enPosts.length === 0) {
    enPosts = SITE_CONFIG.featuredPosts.map((p) => ({
      slug: p.slug,
      lang: 'en',
      title: p.en.title,
      description: p.en.description,
      category: p.category.en,
      pubDate: p.pubDate,
    }));
  }

  if (zhPosts.length === 0) {
    zhPosts = SITE_CONFIG.featuredPosts.map((p) => ({
      slug: p.slug,
      lang: 'zh',
      title: p.zh.title,
      description: p.zh.description,
      category: p.category.zh,
      pubDate: p.pubDate,
    }));
  }

  const lines: string[] = [
    `# ${SITE_CONFIG.name} (${SITE_CONFIG.zhBrand})`,
    '',
    `> Enterprise Token Economics, Open-Source Cloud FinOps, and Orchestrated Multi-Agent Cost Reduction Platform by ${SITE_CONFIG.name}. Strictly Zero Third-Party Ads. Contact: ${SITE_CONFIG.contactEmail}`,
    '',
    'CostLean AI helps engineering teams, CFOs, and enterprise operators cut LLM API & AWS cloud waste by 30%–68% via deterministic counterfactual log replay and the `LeanRouter` gateway, then scale automated cost reduction across the 75% operational cost iceberg (Customer Ops, Marketing & Sales, Procurement, Finance & G&A, and Software Engineering) through persistent `Manager -> Sub-Bot` workbenches (`SOUL.md` + `MEMORY.md`).',
    '',
    '## Core Entry Points & Interactive Tools',
    '',
    `- [English Brand Portal](${SITE_CONFIG.siteUrl}/): Executive overview, 10-second P&L savings calculator, 1+5 full-stack FinOps matrix, CostLean CLEAR™ governance, and transparent 3-tier pricing.`,
    `- [Chinese Brand Portal / 简体中文官网](${SITE_CONFIG.siteUrl}/zh/): 企业级 Token 经济学、1+5 全价值链降本矩阵、下一代总管编队工作台与三级透明定价。`,
    `- [Free Counterfactual Bill Scanner (EN)](${SITE_CONFIG.siteUrl}/scanner/): 100% browser-local (0 Bytes Uploaded) analyzer for OpenAI/Anthropic/OpenRouter CSVs, Orca/OpenCode JSONL logs, AWS Cost Explorer NAT Gateway bills, and SaaS subscriptions.`,
    `- [免费本地账单止血扫描器 (ZH)](${SITE_CONFIG.siteUrl}/zh/scanner/): 免登录、0 字节上传纯前端反事实重算扫描台，秒级定位大模型 API、多常驻 Bot 与 AWS NAT 网关漏损。`,
    `- [CostLean Next-Gen Agentic Workbench](${SITE_CONFIG.workbenchUrl}): Unified LeanCredits wallet (\`1 USD = 100 LeanCredits\`), \`sk-lean-*\` OpenAI-compatible routing gateway (\`${SITE_CONFIG.apiGatewayUrl}\`), 1+5 vertical FinOps Skills, MCP connectors, and 3-second custom \`/w/<slug>\` workspace provisioning via \`costlean-workbench-builder\`.`,
    '',
    '## Product & Governance Architecture Summary',
    '',
    '- **1+5 Full-Value-Chain Matrix**:',
    '  - **Base 0 (25% Compute & Cloud Layer)**: `LeanRouter` semantic caching + confidence-aware model tiering (-30% to -68% API spend, <=2% quality delta) + open-source `steampipe-mod-aws-thrifty`, `Cloud Custodian`, and ARM `t4g.nano` `fck-nat` (-85%+ AWS NAT Gateway fees).',
    '  - **Function 1 (Customer Ops)**: Ticket triage, compressed private RAG, and sentiment/refund HITL gates (-50% manual intervention, +30%–45% resolution speed).',
    '  - **Function 2 (Marketing & Sales)**: Meta/Google zero-conversion search-term shielding + programmatic SEO/GEO matrix (-25% campaign deployment cost).',
    '  - **Function 3 (Procurement & Supply Chain)**: Multi-vendor BOM/quote normalization and contract auto-renewal risk checks (2%–8% direct sourcing savings).',
    '  - **Function 4 (Finance, Legal & G&A)**: Deterministic Python/SQL 3-way invoice reconciliation + 30-day zombie SaaS seat reclamation (-40% to -60% review hours, zero LLM math hallucinations).',
    '  - **Function 5 (Software Engineering)**: `sk-lean-*` coding gateway + `Orca + OpenCode` multi-bot context pruning & CI runner optimization (+20%–50%+ engineering velocity).',
    '- **CostLean CLEAR™ Governance Control Plane**: Cost Attribution & Hard Circuit Breakers · Lineage & Verifiable Proof · Encrypted & Zero-Upload Isolation · Agentic Manager-Subordinate Orchestration · Rewired End-to-End Workflows.',
    '- **Transparent 3-Tier Pricing (`1 USD = 100 LeanCredits`, Three-Bucket Priority: `sub_credits` -> `topup_credits` -> `bonus_credits`)**:',
    '  - **Tier 0 & 1 ($0)**: Unlimited local `/scanner/` replays + `30` Guest Credits + `+100` Sign-up Credits.',
    '  - **Tier 2 ($4.99 / $19 / $49 Never-Expire Packs or $19/mo Pro)**: Pro includes `2,500 LeanCredits/mo`, 3 free `/w/<slug>` custom multi-bot hubs, `sk-lean-pro-*` gateway key, and TCC two-phase atomic billing (100% refund on upstream failure).',
    '  - **Tier 3 ($499–$2,999 Custom Build / $399+/mo Enterprise)**: Multi-BU chargeback ledgers, SOC2/PIPL/GDPR compliance routing, private ERP/SQL MCP integration, and Docker / Kubernetes Helm private cloud deployment.',
    '- **Founding Leadership**: Andy (Co-Founder & CEO, 20+ years in enterprise strategy, management accounting & AI P&L transformation) and Dr. Ye (Co-Founder & CTO, Jointly trained PhD in CS, Associate Professor, JCR Q1 author & LLM routing patent inventor).',
    '',
    '## Engineering & Executive Playbooks (English — `/blog/`)',
    '',
    `- [All English Insights](${SITE_CONFIG.siteUrl}/blog/)`,
  ];

  for (const post of enPosts) {
    lines.push(
      `- [${post.title}](${SITE_CONFIG.siteUrl}/blog/${post.slug}/): ${post.description}`
    );
    if (post.keyTakeaways && post.keyTakeaways.length > 0) {
      for (const takeaway of post.keyTakeaways.slice(0, 3)) {
        lines.push(`  - Key Takeaway: ${takeaway}`);
      }
    }
  }

  lines.push(
    '',
    '## 深度实战与高管洞察专栏 (简体中文 — `/zh/blog/`)',
    '',
    `- [全部中文深度专栏](${SITE_CONFIG.siteUrl}/zh/blog/)`
  );

  for (const post of zhPosts) {
    lines.push(
      `- [${post.title}](${SITE_CONFIG.siteUrl}/zh/blog/${post.slug}/): ${post.description}`
    );
    if (post.keyTakeaways && post.keyTakeaways.length > 0) {
      for (const takeaway of post.keyTakeaways.slice(0, 3)) {
        lines.push(`  - 核心要点：${takeaway}`);
      }
    }
  }

  lines.push(
    '',
    '## Machine-Readable Feeds',
    '',
    `- [RSS 2.0 Feed](${SITE_CONFIG.siteUrl}/rss.xml)`,
    `- [XML Sitemap](${SITE_CONFIG.siteUrl}/sitemap-index.xml)`,
    `- Contact Email: ${SITE_CONFIG.contactEmail}`,
    ''
  );

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
    },
  });
};
