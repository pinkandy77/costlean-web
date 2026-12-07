/**
 * Site-wide constants.
 *
 * Blog listings are NOT configured here: every page that shows articles queries
 * the content collection (`getCollection('blog')`) so the CMS remains the single
 * source of truth. `featuredPosts` is kept as an empty array only for backwards
 * compatibility with older imports.
 */
export interface FeaturedPostItem {
  slug: string;
  category: { en: string; zh: string; ja?: string };
  readTime: { en: string; zh: string; ja?: string };
  pubDate: string;
  en: { title: string; description: string };
  zh: { title: string; description: string };
  ja?: { title: string; description: string };
}

export interface FounderItem {
  id: string;
  name: { en: string; zh: string; ja: string };
  role: { en: string; zh: string; ja: string };
  credentials: { en: string; zh: string; ja: string };
  bio: { en: string; zh: string; ja: string };
}

const founders: FounderItem[] = [
  {
    id: 'andy',
    name: { en: 'Andy', zh: 'Andy', ja: 'Andy' },
    role: { en: 'Co-Founder & CEO', zh: '联合创始人 · CEO', ja: '共同創業者 兼 CEO' },
    credentials: {
      en: '20+ years in corporate strategy, management accounting and spend governance',
      zh: '20 余年企业战略、管理会计与支出治理经验',
      ja: '企業戦略・管理会計・支出ガバナンス領域で20年以上の経験',
    },
    bio: {
      en: 'Leads the audit methodology: activity-based cost attribution, line-level reconciliation and the approval gates that decide which AI workflow changes reach production.',
      zh: '负责审计方法论：作业成本法归集、行号级对账，以及决定哪些 AI 工作流改动可以进入生产的审批门控。',
      ja: '監査方法論を統括。活動基準原価計算（ABC）による原価配賦、行番号単位の明細照合、およびどの AI ワークフロー変更を本番環境へ昇格させるかを決定する承認ゲートを設計。',
    },
  },
  {
    id: 'dr-ye',
    name: { en: 'Dr. Ye', zh: '叶博士', ja: '葉博士' },
    role: { en: 'Co-Founder & CTO', zh: '联合创始人 · CTO', ja: '共同創業者 兼 CTO' },
    credentials: {
      en: 'PhD in Computer Science · Associate Professor · peer-reviewed author in distributed intelligence',
      zh: '计算机科学博士 · 副教授 · 分布式智能方向同行评审论文作者',
      ja: 'コンピュータサイエンス博士・准教授・分散知能分野の査読付き論文著者',
    },
    bio: {
      en: 'Leads routing and evaluation research: contrastive task representations, conformal risk control for model selection, and context compression for multi-step agents. Related routing methods are patent-pending (applications filed).',
      zh: '负责路由与评测研究：任务对比表征、面向模型选择的保形风险控制，以及多步智能体的上下文压缩。相关路由方法已提交专利申请（patent-pending）。',
      ja: 'ルーティングおよび評価研究を統括。タスク対照表現、モデル選択のためのコンフォーマルリスク制御、マルチステップエージェントのコンテキスト圧縮を主導。関連ルーティング手法は特許出願中（patent-pending）。',
    },
  },
];

export const SITE_CONFIG = {
  name: 'CostLean AI',
  zhBrand: 'CostLean AI · 智省 AI',
  legalEntity: 'CostLean AI',
  siteUrl: 'https://www.costlean.com',
  workbenchUrl: 'https://app.costlean.com',
  apiGatewayUrl: 'https://api.costlean.com/v1',
  contactEmail: 'costleanai@gmail.com',
  governanceFramework: 'CostLean CLEAR™',
  defaultOgImage: '/og/default-og.svg',
  tagline: {
    en: 'Enterprise AI Spend Audit & Agentic Cost Governance',
    zh: '企业 AI 用量审计与智能体成本治理',
    ja: 'エンタープライズ AI 支出監査・エージェントコストガバナンス',
  },
  founders,
  /** @deprecated Use getCollection('blog'). Kept empty for compatibility. */
  featuredPosts: [] as FeaturedPostItem[],
} as const;

export function normalizeSitePath(path: string): string {
  if (!path || path === '/') return '/';
  const [pathname, hash] = path.split('#');
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const isFileAsset = /\.[a-z0-9]+$/i.test(clean);
  const withSlash = isFileAsset || clean.endsWith('/') ? clean : `${clean}/`;
  return hash ? `${withSlash}#${hash}` : withSlash;
}
