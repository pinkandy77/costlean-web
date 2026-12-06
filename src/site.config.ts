export interface FeaturedPostItem {
  slug: string;
  category: { en: string; zh: string };
  readTime: { en: string; zh: string };
  pubDate: string;
  en: {
    title: string;
    description: string;
  };
  zh: {
    title: string;
    description: string;
  };
}

export const SITE_CONFIG = {
  name: 'CostLean AI',
  zhBrand: 'CostLean AI 智省科技',
  legalEntity: 'CostLean AI Limited (Hong Kong)',
  siteUrl: 'https://costlean.com',
  workbenchUrl: 'https://app.costlean.com',
  apiGatewayUrl: 'https://api.costlean.com/v1',
  contactEmail: 'hello@costlean.com',
  governanceFramework: 'CostLean CLEAR™',
  zeroAdsCommitment: {
    en: 'Zero Third-Party Ads · 100% Executive & Audit Grade',
    zh: '零第三方展示广告承诺 · 企业审计级纯净门户',
  },
  founders: [
    {
      id: 'andy',
      name: { en: 'Andy', zh: 'Andy' },
      role: { en: 'Co-Founder & CEO', zh: '联合创始人兼首席执行官 (Co-Founder & CEO)' },
      credentials: {
        en: '20+ Years in Enterprise Strategy, Management Accounting & AI P&L Transformation',
        zh: '20+ 年企业战略、管理会计与 AI 驱动降本增效转型实战经验',
      },
      bio: {
        en: 'Brings over two decades of executive experience in corporate strategy, management accounting, spend governance, and end-to-end operational restructuring. Architects CostLean’s 1+5 full-value-chain cost reduction playbooks and deterministic financial reconciliation guardrails that convert raw token savings into verifiable EBIT expansion.',
        zh: '拥有逾二十年企业经营战略、管理会计体系搭建、全口径支出治理与端到端业务流程重塑经验。主导设计 CostLean「1+5 全价值链降本矩阵」与确定性财务勾稽风控标准，致力于将底层算力节省真正转化为经审计的企业经营利润（EBIT）。',
      },
    },
    {
      id: 'dr-ye',
      name: { en: 'Dr. Ye', zh: '叶博士 (Dr. Ye)' },
      role: { en: 'Co-Founder & CTO', zh: '联合创始人兼首席技术官 (Co-Founder & CTO)' },
      credentials: {
        en: 'Jointly Trained PhD in Computer Science · Associate Professor · JCR Q1 Author & LLM Routing Patent Inventor',
        zh: '知名研究型大学联合培养计算机博士 · 副教授 · 多篇 JCR Q1 顶刊作者与大模型路由发明专利持有人',
      },
      bio: {
        en: 'Jointly trained PhD in Computer Science from leading research universities and tenured Associate Professor. Published multiple JCR Q1 journal papers in distributed intelligence and optimization, and holds core invention patents in confidence-aware LLM routing, semantic caching, and multi-agent context compression powering LeanRouter.',
        zh: '知名研究型大学联合培养计算机科学博士、副教授，在分布式智能与组合优化领域发表多篇 JCR Q1 国际顶刊论文，并持有置信度感知大模型路由、租户级语义缓存与多智能体上下文压缩等多项核心发明专利，主导研发 LeanRouter 四级省钱网关引擎。',
      },
    },
  ],
  featuredPosts: [
    {
      slug: 'from-tokenomics-to-enterprise-cost-reduction',
      category: { en: 'Enterprise P&L Strategy', zh: '企业全面降本战略' },
      readTime: { en: '8 min read', zh: '约 8 分钟阅读' },
      pubDate: '2026-04-02',
      en: {
        title: 'From Token Economics to Full-Stack Enterprise Cost Reduction: Solving the 25% Compute vs. 75% Operational Iceberg',
        description: 'Why optimizing LLM API calls is only the entry wedge—and how agentic workflows eliminate the 75% operational & human-review cost iceberg across 5 business functions.',
      },
      zh: {
        title: '从 Token 经济学到企业全面降本增效：破解“25% 算力与 75% 运营复核成本”冰山',
        description: '深度拆解算力底座与客户运营、营销投流、采购供应链、财务法务、软件研发 1+5 全职能智能体止血路径与投资回报模型。',
      },
    },
    {
      slug: 'orca-opencode-multi-bot-cost-guide',
      category: { en: 'Multi-Agent Engineering', zh: '多智能体编队实战' },
      readTime: { en: '9 min read', zh: '约 9 分钟阅读' },
      pubDate: '2026-04-04',
      en: {
        title: 'Running Persistent Multi-Bot Fleets (Orca + OpenCode + SOUL.md) at 70% Lower Token Spend',
        description: 'A production blueprint for manager-to-subordinate task decomposition, plaintext SOUL.md/MEMORY.md persistence, Cron circuit breakers, and LeanRouter tiering.',
      },
      zh: {
        title: 'Orca + OpenCode 多常驻 Bot 编队实战：用总管拆单、SOUL.md 记忆与省钱路由砍掉 70% 算力账单',
        description: '完整呈现 opencode.json 配置、总管与部门子 Bot 上下级派单协议、纯文本记忆沉淀及后台 Cron 四道防烧穿守则。',
      },
    },
    {
      slug: 'aws-nat-gateway-open-source-finops',
      category: { en: 'Cloud FinOps', zh: '多云基础设施止血' },
      readTime: { en: '7 min read', zh: '约 7 分钟阅读' },
      pubDate: '2026-04-06',
      en: {
        title: 'Slashing AWS NAT Gateway & Idle Cloud Bills by 85% with Open-Source FinOps',
        description: 'Step-by-step surgical remediation using steampipe-mod-aws-thrifty, free S3/DynamoDB VPC Gateway Endpoints, Cloud Custodian, and ARM t4g.nano fck-nat.',
      },
      zh: {
        title: '砍掉 85% AWS NAT 网关与闲置云账单：基于开源 FinOps 工具链的止血实战指南',
        description: '详解如何结合 steampipe-mod-aws-thrifty、免费 S3 VPC 网关终端节点、Cloud Custodian 与 fck-nat 将云网络过路费压缩九成。',
      },
    },
    {
      slug: 'counterfactual-log-replay-llm-routing',
      category: { en: 'Tokenomics & Routing', zh: '路由与缓存算法' },
      readTime: { en: '8 min read', zh: '约 8 分钟阅读' },
      pubDate: '2026-04-08',
      en: {
        title: 'How 30-Second Counterfactual Log Replay Works: Semantic Caching & Tiered Model Routing Explained',
        description: 'Inside zero-upload browser log replay: deterministic counterfactual math combining RouteLLM-grade routing, prefix caching, and loop suppression.',
      },
      zh: {
        title: '免登录 30 秒算出省一半 API 账单：反事实日志回放、语义缓存与分级路由硬核原理解析',
        description: '揭秘 0 字节上传纯浏览器反事实回放引擎背后的确定性重算公式、语义前缀缓存命中率与置信度感知分级路由机制。',
      },
    },
    {
      slug: 'beyond-pilots-clear-governance',
      category: { en: 'AI Governance', zh: '企业级 AI 治理' },
      readTime: { en: '7 min read', zh: '约 7 分钟阅读' },
      pubDate: '2026-04-10',
      en: {
        title: 'Why 94% of AI Pilots Stall Before EBIT: Building the CostLean CLEAR™ Control Plane',
        description: 'Bridging the gap between impressive AI demos and audited P&L impact through Cost, Lineage, Encrypted Isolation, Agentic Orchestration, and Rewired Workflows.',
      },
      zh: {
        title: '为什么 94% 的企业 AI 试点止步于财报利润之前：构建 CostLean CLEAR™ 五维治理控制面',
        description: '从成本归因、全链路溯源、加密沙箱隔离、总管编排到端到端流程重塑，打通企业级 AI 落地的最后一公里。',
      },
    },
    {
      slug: 'next-gen-ai-relay-custom-workbench-mcp',
      category: { en: 'Workbench & MCP', zh: '下一代工作台与 MCP' },
      readTime: { en: '8 min read', zh: '约 8 分钟阅读' },
      pubDate: '2026-04-12',
      en: {
        title: 'Beyond Raw API Keys: Next-Gen AI Workbenches & Provisioning Custom Agent Teams via Skill and MCP',
        description: 'Why commodity API relays are structurally broken—and how unified LeanCredits wallets, persistent Bot org trees, and MCP skills provision custom /w/<slug> hubs in 3 seconds.',
      },
      zh: {
        title: '告别低毛利裸 Key 中转站：下一代 AI 工作台如何用 Skill 与 MCP 3 秒定制企业专属部门编队',
        description: '对比传统裸 API 转发困局，解析一钱包双通道、总管+子 Bot 持久记忆团队与 costlean-workbench-builder 一键建站范式。',
      },
    },
  ] satisfies FeaturedPostItem[],
} as const;

export function normalizeSitePath(path: string): string {
  if (!path || path === '/') return '/';
  const [pathname, hash] = path.split('#');
  const clean = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const isFileAsset = /\.[a-z0-9]+$/i.test(clean);
  const withSlash = isFileAsset || clean.endsWith('/') ? clean : `${clean}/`;
  return hash ? `${withSlash}#${hash}` : withSlash;
}
