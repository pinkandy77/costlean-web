import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { SITE_CONFIG } from '../site.config';

function resolveSlug(rawId: string, translationSlug?: string): string {
  const base = translationSlug && translationSlug.trim() ? translationSlug : rawId;
  return base
    .replace(/\\/g, '/')
    .replace(/^(en|zh)\//i, '')
    .replace(/\.(mdx|md)$/i, '')
    .replace(/^\/+|\/+$/g, '');
}

export async function GET(context: APIContext) {
  const posts = await getCollection('blog');
  const sorted = posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());

  return rss({
    title: 'CostLean AI — Enterprise Tokenomics, FinOps & Multi-Agent Playbooks',
    description:
      'Bilingual (EN & ZH) technical deep dives on LLM cost routing, counterfactual log replay, Orca + OpenCode multi-bot fleets, AWS NAT Gateway FinOps, and CostLean CLEAR™ governance.',
    site: context.site ?? SITE_CONFIG.siteUrl,
    items: sorted.map((post) => {
      const slug = resolveSlug(post.id, post.data.translationSlug);
      const link = post.data.lang === 'zh' ? `/zh/blog/${slug}/` : `/blog/${slug}/`;
      return {
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.pubDate,
        link,
        categories: [post.data.category, ...post.data.tags],
        author: post.data.author,
      };
    }),
    customData: `<language>en-us</language><managingEditor>${SITE_CONFIG.contactEmail} (${SITE_CONFIG.legalEntity})</managingEditor>`,
  });
}
