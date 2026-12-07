import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE_CONFIG } from '../site.config';
import { getPublishedPosts } from '../lib/blog';

export async function GET(context: APIContext) {
  const posts = await getPublishedPosts();

  return rss({
    title: 'CostLean AI — Deterministic Tokenomics, Cloud FinOps & CLEAR™ Governance',
    description:
      'Trilingual (EN, ZH & JA) research and engineering essays on CPCVO unit economics, Activity-Based Costing, conformal LLM routing, counterfactual log replay, and AWS network cost audits.',
    site: context.site ?? SITE_CONFIG.siteUrl,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.effectiveDate,
      link: post.href,
      categories: [post.data.category, ...post.data.tags],
      author: post.data.author,
    })),
    customData: `<language>en-us</language><managingEditor>${SITE_CONFIG.contactEmail} (${SITE_CONFIG.name})</managingEditor>`,
  });
}
