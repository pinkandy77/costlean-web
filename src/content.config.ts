import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string().min(4),
    description: z.string().min(16),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    publishAt: z.string().optional(),
    draft: z.boolean().default(false),
    lang: z.enum(['en', 'zh', 'ja']),
    translationKey: z.string().optional(),
    translationSlug: z.string().optional(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    author: z.enum(['Andy', 'Dr. Ye', '叶博士', '葉博士']),
    readTime: z.string(),
    keyTakeaways: z.array(z.string()).default([]),
    featured: z.boolean().optional().default(false),
    ctaType: z.enum(['scanner', 'workbench', 'none']).default('scanner'),
    ogImage: z.string().optional(),
  }),
});

export const collections = { blog };
