import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    summary: z.string(),
    version: z.string(),
    status: z.enum(['live', 'building', 'archived']),
    category: z.string(),
    featured: z.boolean().default(false),
    order: z.number().int().default(100),
    platforms: z.array(z.string()).min(1),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Accent must be a 6-digit hex color'),
    heroImage: z.string(),
    gallery: z.array(
      z.object({
        src: z.string(),
        alt: z.string(),
        caption: z.string(),
      }),
    ),
    highlights: z.array(
      z.object({
        title: z.string(),
        detail: z.string(),
      }),
    ),
    links: z.object({
      website: z.string().url().optional(),
      firefox: z.string().url().optional(),
      edge: z.string().url().optional(),
      chrome: z.string().url().optional(),
      github: z.string().url().optional(),
    }),
    techStack: z.array(z.string()).min(1),
  }),
});

export const collections = { projects };
