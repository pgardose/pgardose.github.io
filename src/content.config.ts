import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * One Markdown file per project. The frontmatter feeds the holotable panel in
 * the 3D lab and the flat view; the Markdown body is the case-study page.
 */
const projects = defineCollection({
  loader: glob({ base: './src/content/projects', pattern: '*.md' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number(),
      /** front = the three brighter pedestals facing the visitor */
      tier: z.enum(['front', 'back']),
      pitch: z.string(),
      /** One line for the floorplan block and the lab's project list, 60 characters or fewer */
      blurb: z.string().max(60).optional(),
      role: z.string(),
      hardPart: z.string(),
      stack: z.array(z.string()),
      /** Optional status line, e.g. "In active development" */
      status: z.string().optional(),
      /** Shown next to the status as "last updated" */
      updated: z.coerce.date().optional(),
      team: z.string().optional(),
      repo: z.url().optional(),
      /**
       * Private code: shown instead of a repo link, e.g. "Code private". The site adds
       * "watch the demo" only when `video` is set, so it never promises a demo that isn't there.
       */
      privateNote: z.string().optional(),
      /** Path under /public, e.g. /media/orrery.mp4. Leave out until a demo exists. */
      video: z.string().optional(),
      /** A tighter crop of the first screenshot, for small frames (the core block, the lab panel) */
      thumb: image().optional(),
      screenshots: z
        .array(z.object({ src: image(), alt: z.string(), caption: z.string().optional() }))
        .default([]),
    }),
});

export const collections = { projects };
