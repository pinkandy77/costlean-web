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
  category: { en: string; zh: string };
  readTime: { en: string; zh: string };
  pubDate: string;
  en: { title: string; description: string };
  zh: { title: string; description: string };
}

export interface FounderItem {
  id: string;
  name: { en: string; zh: string };
  role: { en: string; zh: string };
  credentials: { en: string; zh: string };
  bio: { en: string; zh: string };
}

const founders: FounderItem[] = [
  {
    id: 'andy',
    name: { en: 'Andy', zh: 'Andy' },
    role: { en: 'Co-Founder & CEO', zh: '联合创始人 · CEO' },
    credentials: {
      en: '20+ years in corporate strategy, management accounting and spend governance',
      zh: '20 余年企业战略、管理会计与支出治理经验',
    },
    bio: {
      en: 'Leads the audit methodology: activity-based cost attribution, line-level reconciliation and the approval gates that decide which AI workflow changes reach production.',
      zh: '负责审计方法论：作业成本法归集、行号级对账，以及决定哪些 AI 工作流改动可以进入生产的审批门控。',
    },
  },
  {
    id: 'dr-ye',
    name: { en: 'Dr. Ye', zh: '叶博士' },
    role: { en: 'Co-Founder & CTO', zh: '联合创始人 · CTO' },
    credentials: {
      en: 'PhD in Computer Science · Associate Professor · peer-reviewed author in distributed intelligence',
      zh: '计算机科学博士 · 副教授 · 分布式智能方向同行评审论文作者',
    },
    bio: {
      en: 'Leads routing and evaluation research: contrastive task representations, conformal risk control for model selection, and context compression for multi-step agents. Related routing methods are patent-pending (applications filed).',
      zh: '负责路由与评测研究：任务对比表征、面向模型选择的保形风险控制，以及多步智能体的上下文压缩。相关路由方法已提交专利申请（patent-pending）。',
    },
  },
];

export const SITE_CONFIG = {
  name: 'CostLean AI',
  zhBrand: 'CostLean AI · 智省 AI',
  legalEntity: 'CostLean AI',
  siteUrl: 'https://costlean.com',
  workbenchUrl: 'https://app.costlean.com',
  apiGatewayUrl: 'https://api.costlean.com/v1',
  contactEmail: 'costleanai@gmail.com',
  governanceFramework: 'CostLean CLEAR™',
  defaultOgImage: '/og/default-og.svg',
  tagline: {
    en: 'Enterprise AI Spend Audit & Agentic Cost Governance',
    zh: '企业 AI 用量审计与智能体成本治理',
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
