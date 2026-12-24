import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { OBJECTS } from './lib/objects';
import { LINE_IDS } from './lib/lines';

const posts = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    titleHi: z.string().default(''),
    summary: z.string().max(200),
    date: z.coerce.date(),
    lines: z.array(z.enum(LINE_IDS)).min(1),
    tags: z.array(z.string()).default([]),
    popular: z.boolean().default(false),
    // One of the names in src/lib/objects.ts. Empty means "choose for me".
    stationObject: z.enum(['', ...OBJECTS]).default(''),
    externalUrl: z.union([z.literal(''), z.url()]).default(''),
    // Optional: a real read count, shown on the name board.
    reads: z.number().optional(),
  }),
});
export const collections = { posts };
