import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../site.config';
import { getPublishedPosts } from '../lib/blog';

export const GET: APIRoute = async () => {
  const [enPosts, zhPosts, jaPosts] = await Promise.all([
    getPublishedPosts('en'),
    getPublishedPosts('zh'),
    getPublishedPosts('ja'),
  ]);

  const lines: string[] = [
    `# ${SITE_CONFIG.name} (${SITE_CONFIG.zhBrand})`,
    '',
    `> Deterministic AI & Cloud Cost Audit Platform, Enterprise Tokenomics Framework, and CostLean CLEAR™ Governance Control Plane by ${SITE_CONFIG.name}. Zero Third-Party Ads. Contact: ${SITE_CONFIG.contactEmail}`,
    '',
    'CostLean AI enables engineering leaders, FinOps teams, and CFOs to reconcile LLM API, cloud networking, and SaaS billing exports locally in browser memory (0 bytes uploaded), enforce conformal risk-controlled LLM routing through an OpenAI-compatible cost governance gateway, and trace AI workflow spend into general-ledger P&L accounts via Activity-Based Costing (ABC).',
    '',
    '## Core Entry Points',
    '',
    `- [English Portal](${SITE_CONFIG.siteUrl}/): Four Laws of Enterprise Tokenomics, Activity-Based Costing P&L attribution, CostLean CLEAR™ control plane, and row-level audit methodology.`,
    `- [Chinese Portal / 简体中文门户](${SITE_CONFIG.siteUrl}/zh/): 企业级 Token 经济学四大定律、作业成本法（ABC）四阶损益穿透、CostLean CLEAR™ 治理框架与行级账单核验体系。`,
    `- [Japanese Portal / 日本語ポータル](${SITE_CONFIG.siteUrl}/ja/): トークン経済学の4原則、活動基準原価計算（ABC）の4段階損益浸透、CostLean CLEAR™ 統制プレーン、行番号単位の請求監査メソドロジー。`,
    `- [Local Deterministic Bill Scanner (EN)](${SITE_CONFIG.siteUrl}/scanner/): Browser-local (0 bytes uploaded) RFC 4180 CSV & JSONL auditor separating observed invoice facts, verifiable repricing deltas, and unverified optimization leads.`,
    `- [本地确定性账单审计器 (ZH)](${SITE_CONFIG.siteUrl}/zh/scanner/): 纯浏览器内存级账单对账工具，严格区分观测发票事实、可核验重定价差额与待核实优化线索。`,
    `- [ローカル決定論的請求監査スキャナー (JA)](${SITE_CONFIG.siteUrl}/ja/scanner/): ブラウザ内メモリ完結（外部送信 0 バイト）の請求明細照合ツール。検証済み回収可能額と評価待ち最適化候補を厳格に分離。`,
    `- [Cost Governance Gateway & Workspace](${SITE_CONFIG.workbenchUrl}): Unified LeanCredits ledger (1 USD = 100 LeanCredits), OpenAI-compatible cost governance gateway (${SITE_CONFIG.apiGatewayUrl}), and read-only SQL/MCP tabular audit execution.`,
    `- [Public Pricing & MoR Billing Disclosure](${SITE_CONFIG.siteUrl}/pricing/): Public no-login pricing for Explorer ($0), CostLean Pro Monthly ($19.00 USD/mo), permanent credit packs ($4.99 / $19.00 / $49.00), Waffo Pancake Merchant-of-Record disclosure, and supported LLM catalog.`,
    `- [Terms of Service](${SITE_CONFIG.siteUrl}/terms/) | [Privacy Policy](${SITE_CONFIG.siteUrl}/privacy/) | [AI Content & Acceptable Use Policy](${SITE_CONFIG.siteUrl}/acceptable-use/)`,
    '',
    '## Theoretical & Engineering Foundations',
    '',
    '- **Four Laws of Enterprise Tokenomics**:',
    '  1. **Jevons Paradox & Quadratic Context Accumulation**: Multi-step agent loops accumulate input context at O(K^2), multiplying token volume even when per-million token list prices decline.',
    '  2. **Quality-Cost-Latency Pareto Frontier**: Constrained optimization locking quality drift within <= 2.0% and gateway p95 overhead within <= 50ms.',
    '  3. **Principal-Agent Verification Equation (CPCVO)**: Within single AI workflow variable cost (20%-25% compute vs. 70%-75% human verification & rework tax), CPCVO = [C_token + C_infra + t_review(u, L_lineage) * w_human + p_rework(Q) * C_rework] / (1 - p_abort(Q)).',
    '  4. **Activity-Based Costing (ABC) Four-Stage P&L Penetration**: Maps raw Resource Pools (tokens, cloud IOPS, review minutes) -> Activity Cost Pools -> Business Cost Objects (BU chargeback) -> Operating P&L (COGS & SG&A), separating direct bill reductions from released review hours.',
    '- **Dual-Tower Contrastive & Conformal Risk Control Gateway (Patent-Pending Architecture)**:',
    '  - Replaces binary preference classifiers with a shared Query-Model contrastive embedding space, conformal lower-confidence bound routing, KV-cache-pinned salience compression, and entity/polarity-guarded semantic caching.',
    '- **CostLean CLEAR™ Five-Pillar Governance Control Plane** (synthesizing FinOps Foundation, NIST AI RMF, Gartner AI TRiSM, BCG 10-20-70, Bain Zero-Based Process Redesign, and Agentic Factory practices):',
    '  - **C**: Cost & Tokenomics Engine',
    '  - **L**: Lineage, Eval & Reliability',
    '  - **E**: Encrypted Isolation & Sovereignty Guardrails',
    '  - **A**: Agentic Orchestration & Controlled MCP',
    '  - **R**: Rewired Workflows & Human Gates',
    '- **Transparent Credit Denominations (`1 USD = 100 LeanCredits`)**:',
    '  - Local `/scanner/` audits: $0 (unlimited browser-local runs).',
    '  - Starter credit pack: $4.99 for 500 LeanCredits (non-expiring); Pro workspace: $19/month including 2,500 LeanCredits/month and atomic TCC reserve/settle/refund accounting.',
    '- **Founding Leadership**: Andy (Co-Founder & CEO, 20+ years in enterprise strategy, management accounting & ABC cost governance) and Dr. Ye (Co-Founder & CTO, Jointly trained PhD in Computer Science, Associate Professor & JCR Q1 author).',
    '',
    `## Research & Engineering Playbooks (English — ${enPosts.length} Published)`,
    '',
    `- [All English Essays](${SITE_CONFIG.siteUrl}/blog/)`,
  ];

  for (const post of enPosts) {
    lines.push(`- [${post.data.title}](${SITE_CONFIG.siteUrl}${post.href}): ${post.data.description}`);
    for (const takeaway of post.data.keyTakeaways.slice(0, 3)) {
      lines.push(`  - Key Takeaway: ${takeaway}`);
    }
  }

  lines.push(
    '',
    `## 研究与工程专栏 (简体中文 — 已发布 ${zhPosts.length} 篇)`,
    '',
    `- [全部中文专栏文章](${SITE_CONFIG.siteUrl}/zh/blog/)`
  );

  for (const post of zhPosts) {
    lines.push(`- [${post.data.title}](${SITE_CONFIG.siteUrl}${post.href}): ${post.data.description}`);
    for (const takeaway of post.data.keyTakeaways.slice(0, 3)) {
      lines.push(`  - 核心结论：${takeaway}`);
    }
  }

  lines.push(
    '',
    `## リサーチ＆エンジニアリング論考 (日本語 — 公開済み ${jaPosts.length} 本)`,
    '',
    `- [すべての日本語記事](${SITE_CONFIG.siteUrl}/ja/blog/)`
  );

  for (const post of jaPosts) {
    lines.push(`- [${post.data.title}](${SITE_CONFIG.siteUrl}${post.href}): ${post.data.description}`);
    for (const takeaway of post.data.keyTakeaways.slice(0, 3)) {
      lines.push(`  - 主要結論：${takeaway}`);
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
