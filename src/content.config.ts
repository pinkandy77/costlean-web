import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    lang: z.enum(['en', 'zh']),
    translationSlug: z.string(),
    category: z.string(),
    tags: z.array(z.string()),
    author: z.string(),
    readTime: z.string(),
    keyTakeaways: z.array(z.string()),
    featured: z.boolean().optional().default(false),
  }),
});

export const collections = { blog };
