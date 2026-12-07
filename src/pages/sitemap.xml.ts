import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../site.config';
import { getPublishedPosts, type BlogLang } from '../lib/blog';

const HREFLANG_MAP: Record<BlogLang, string> = {
  en: 'en',
  zh: 'zh-Hans',
  ja: 'ja',
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async () => {
  const base = SITE_CONFIG.siteUrl.replace(/\/+$/, '');
  const nowIso = new Date().toISOString().slice(0, 10);

  const staticGroups: Array<{
    priority: string;
    changefreq: string;
    paths: Record<BlogLang, string>;
  }> = [
    {
      priority: '1.0',
      changefreq: 'weekly',
      paths: { en: '/', zh: '/zh/', ja: '/ja/' },
    },
    {
      priority: '0.9',
      changefreq: 'weekly',
      paths: { en: '/scanner/', zh: '/zh/scanner/', ja: '/ja/scanner/' },
    },
    {
      priority: '0.9',
      changefreq: 'weekly',
      paths: { en: '/blog/', zh: '/zh/blog/', ja: '/ja/blog/' },
    },
    {
      priority: '0.9',
      changefreq: 'weekly',
      paths: { en: '/pricing/', zh: '/zh/pricing/', ja: '/ja/pricing/' },
    },
    {
      priority: '0.6',
      changefreq: 'monthly',
      paths: { en: '/terms/', zh: '/zh/terms/', ja: '/ja/terms/' },
    },
    {
      priority: '0.6',
      changefreq: 'monthly',
      paths: { en: '/privacy/', zh: '/zh/privacy/', ja: '/ja/privacy/' },
    },
    {
      priority: '0.6',
      changefreq: 'monthly',
      paths: { en: '/acceptable-use/', zh: '/zh/acceptable-use/', ja: '/ja/acceptable-use/' },
    },
  ];

  const urlBlocks: string[] = [];

  for (const group of staticGroups) {
    const alternates = [
      `    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(base + group.paths.en)}" />`,
      `    <xhtml:link rel="alternate" hreflang="zh-Hans" href="${escapeXml(base + group.paths.zh)}" />`,
      `    <xhtml:link rel="alternate" hreflang="ja" href="${escapeXml(base + group.paths.ja)}" />`,
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(base + group.paths.en)}" />`,
    ].join('\n');

    for (const lang of ['en', 'zh', 'ja'] as const) {
      urlBlocks.push(
        [
          '  <url>',
          `    <loc>${escapeXml(base + group.paths[lang])}</loc>`,
          `    <lastmod>${nowIso}</lastmod>`,
          `    <changefreq>${group.changefreq}</changefreq>`,
          `    <priority>${group.priority}</priority>`,
          alternates,
          '  </url>',
        ].join('\n')
      );
    }
  }

  const posts = await getPublishedPosts();
  for (const post of posts) {
    const lastmod = post.updatedIso.slice(0, 10);
    const altLinks: string[] = [];
    const altMap: Partial<Record<BlogLang, string>> = {
      ...post.altLangPaths,
      [post.lang]: post.href,
    };

    for (const lang of ['en', 'zh', 'ja'] as const) {
      const p = altMap[lang];
      if (p) {
        altLinks.push(
          `    <xhtml:link rel="alternate" hreflang="${HREFLANG_MAP[lang]}" href="${escapeXml(base + p)}" />`
        );
      }
    }
    if (altMap.en) {
      altLinks.push(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(base + altMap.en)}" />`
      );
    }

    urlBlocks.push(
      [
        '  <url>',
        `    <loc>${escapeXml(base + post.href)}</loc>`,
        `    <lastmod>${lastmod}</lastmod>`,
        '    <changefreq>monthly</changefreq>',
        '    <priority>0.8</priority>',
        ...altLinks,
        '  </url>',
      ].join('\n')
    );
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urlBlocks,
    '</urlset>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
