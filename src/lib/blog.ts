import { getCollection, type CollectionEntry } from 'astro:content';

export type BlogLang = 'en' | 'zh' | 'ja';
export type BlogEntry = CollectionEntry<'blog'>;

export interface EditorialAuthorProfile {
  id: 'andy' | 'dr-ye';
  initials: { en: string; zh: string; ja: string };
  name: { en: string; zh: string; ja: string };
  role: { en: string; zh: string; ja: string };
  credentials: { en: string; zh: string; ja: string };
  bio: { en: string; zh: string; ja: string };
}

export const EDITORIAL_AUTHORS: Record<'andy' | 'dr-ye', EditorialAuthorProfile> = {
  andy: {
    id: 'andy',
    initials: { en: 'AN', zh: 'AN', ja: 'AN' },
    name: { en: 'Andy', zh: 'Andy', ja: 'Andy' },
    role: {
      en: 'Co-Founder & CEO',
      zh: '联合创始人兼首席执行官 (Co-Founder & CEO)',
      ja: '共同創業者 兼 CEO (Co-Founder & CEO)',
    },
    credentials: {
      en: '20+ Years in Enterprise Strategy, Management Accounting & Activity-Based Costing',
      zh: '20+ 年企业战略、管理会计与作业成本法（ABC）损益治理经验',
      ja: '企業戦略・管理会計・活動基準原価計算（ABC）損益ガバナンスで20年以上の経験',
    },
    bio: {
      en: 'Specializes in management accounting, enterprise spend governance, and Activity-Based Costing (ABC) four-stage P&L attribution. Architects CostLean’s CPCVO unit-economics ledger and deterministic financial reconciliation controls.',
      zh: '深耕企业经营战略、管理会计体系搭建与全口径支出治理。主导设计 CostLean 作业成本法（ABC）四阶损益穿透账本、CPCVO 单位经核验成果成本模型与确定性财务勾稽内控标准。',
      ja: '管理会計、エンタープライズ支出ガバナンス、および活動基準原価計算（ABC）の4段階損益配賦を専門とする。CostLean の CPCVO 単位検証済み成果コスト台帳および決定論的な財務照合統制を設計。',
    },
  },
  'dr-ye': {
    id: 'dr-ye',
    initials: { en: 'YE', zh: '叶', ja: '葉' },
    name: { en: 'Dr. Ye', zh: '叶博士 (Dr. Ye)', ja: '葉博士 (Dr. Ye)' },
    role: {
      en: 'Co-Founder & CTO',
      zh: '联合创始人兼首席技术官 (Co-Founder & CTO)',
      ja: '共同創業者 兼 CTO (Co-Founder & CTO)',
    },
    credentials: {
      en: 'PhD in Computer Science · Associate Professor · Peer-Reviewed Author in Distributed Intelligence',
      zh: '计算机科学博士 · 副教授 · 分布式智能与表征学习同行评审论文作者',
      ja: 'コンピュータサイエンス博士・准教授・分散知能および表現学習分野の査読付き論文著者',
    },
    bio: {
      en: 'Leads routing and evaluation research: contrastive task representations, conformal risk control for model selection, and context compression for multi-step agents. Related routing architectures are patent-pending.',
      zh: '负责路由与评测体系研究：任务对比表征编码、面向模型选择的保形风险控制（Conformal Risk Control）与多步智能体上下文压缩。相关路由算法架构已提交专利申请（Patent-Pending）。',
      ja: 'ルーティングおよび評価体系の研究を統括。タスク対照表現エンコーディング、モデル選択のためのコンフォーマルリスク制御（Conformal Risk Control）、マルチステップエージェントのコンテキスト圧縮を主導。関連ルーティングアーキテクチャは特許出願中（Patent-Pending）。',
    },
  },
};

export interface PublishedBlogPost {
  entry: BlogEntry;
  id: string;
  slug: string;
  lang: BlogLang;
  translationKey: string;
  href: string;
  altLangPath: string;
  altLangPaths: Partial<Record<BlogLang, string>>;
  effectiveDate: Date;
  formattedDate: string;
  publishedIso: string;
  updatedIso: string;
  authorProfile: EditorialAuthorProfile;
  data: BlogEntry['data'];
  body: string;
}

export function extractPostSlug(rawId: string): string {
  return rawId
    .replace(/\\/g, '/')
    .replace(/^(en|zh|ja)\//i, '')
    .replace(/\.(mdx|md)$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

export function resolveTranslationKey(entry: BlogEntry): string {
  const key = entry.data.translationKey || entry.data.translationSlug || extractPostSlug(entry.id);
  return key
    .replace(/\\/g, '/')
    .replace(/^(en|zh|ja)\//i, '')
    .replace(/\.(mdx|md)$/i, '')
    .replace(/^\/+|\/+$/g, '')
    .trim();
}

export function getEffectivePublishDate(entry: BlogEntry): Date {
  if (entry.data.publishAt && entry.data.publishAt.trim().length > 0) {
    return new Date(entry.data.publishAt);
  }
  return new Date(entry.data.pubDate);
}

export function isPostPublished(entry: BlogEntry, now: Date = new Date()): boolean {
  if (entry.data.draft) return false;
  const targetDate = getEffectivePublishDate(entry);
  if (Number.isNaN(targetDate.getTime())) return false;
  return targetDate.getTime() <= now.getTime();
}

export function getBlogHref(lang: BlogLang, slug: string): string {
  if (lang === 'ja') return `/ja/blog/${slug}/`;
  if (lang === 'zh') return `/zh/blog/${slug}/`;
  return `/blog/${slug}/`;
}

export function resolveAuthorProfile(author: string): EditorialAuthorProfile {
  const normalized = author.trim().toLowerCase();
  if (
    normalized === 'dr. ye' ||
    normalized.includes('ye') ||
    author.includes('叶') ||
    author.includes('葉')
  ) {
    return EDITORIAL_AUTHORS['dr-ye'];
  }
  return EDITORIAL_AUTHORS.andy;
}

const ALL_BLOG_LANGS: BlogLang[] = ['en', 'zh', 'ja'];

export async function getPublishedPosts(
  lang?: BlogLang,
  now: Date = new Date()
): Promise<PublishedBlogPost[]> {
  const allEntries = await getCollection('blog');
  const publishedEntries = allEntries.filter((entry) => isPostPublished(entry, now));

  // Build map of published entries by "lang:translationKey" so altLangPaths / altLangPath
  // are ONLY emitted when the target translation genuinely exists and has passed its draft & publishAt gate.
  const translationIndex = new Map<string, BlogEntry>();
  for (const entry of publishedEntries) {
    const tKey = resolveTranslationKey(entry);
    translationIndex.set(`${entry.data.lang}:${tKey}`, entry);
  }

  const filtered = lang
    ? publishedEntries.filter((entry) => entry.data.lang === lang)
    : publishedEntries;

  return filtered
    .map((entry) => {
      const slug = extractPostSlug(entry.id);
      const translationKey = resolveTranslationKey(entry);

      const altLangPaths: Partial<Record<BlogLang, string>> = {};
      for (const candidateLang of ALL_BLOG_LANGS) {
        const match = translationIndex.get(`${candidateLang}:${translationKey}`);
        if (match) {
          altLangPaths[candidateLang] = getBlogHref(candidateLang, extractPostSlug(match.id));
        }
      }

      const fallbackOrder: BlogLang[] =
        entry.data.lang === 'en'
          ? ['zh', 'ja']
          : entry.data.lang === 'zh'
            ? ['en', 'ja']
            : ['en', 'zh'];
      let altLangPath = '';
      for (const fb of fallbackOrder) {
        if (altLangPaths[fb]) {
          altLangPath = altLangPaths[fb]!;
          break;
        }
      }

      const effectiveDate = getEffectivePublishDate(entry);
      const publishedIso = effectiveDate.toISOString();
      const updatedDate = entry.data.updatedDate ? new Date(entry.data.updatedDate) : effectiveDate;
      const updatedIso = Number.isNaN(updatedDate.getTime())
        ? publishedIso
        : updatedDate.toISOString();

      return {
        entry,
        id: entry.id,
        slug,
        lang: entry.data.lang,
        translationKey,
        href: getBlogHref(entry.data.lang, slug),
        altLangPath,
        altLangPaths,
        effectiveDate,
        formattedDate: publishedIso.slice(0, 10),
        publishedIso,
        updatedIso,
        authorProfile: resolveAuthorProfile(entry.data.author),
        data: entry.data,
        body: entry.body ?? '',
      };
    })
    .sort((a, b) => b.effectiveDate.valueOf() - a.effectiveDate.valueOf());
}
