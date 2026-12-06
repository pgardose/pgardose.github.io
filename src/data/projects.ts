import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import type { PanelImage, PanelProject, PanelShot } from '../lab/types';
import { netsForStack } from './tech';
import { mailTo } from './profile';

export type ProjectEntry = CollectionEntry<'projects'>;

export async function getProjects(): Promise<ProjectEntry[]> {
  const all = await getCollection('projects');
  return all.sort((a, b) => a.data.order - b.data.order);
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/**
 * One line of at most `max` characters: whole clauses of the text while they
 * fit, else whole words. Never cuts mid-word and never adds an ellipsis.
 */
export function oneLine(text: string, max = 60): string {
  const clean = (s: string) => s.replace(/[\s,;:.]+$/, '');
  if (text.length <= max) return clean(text);
  let out = '';
  for (const clause of text.split(/(?<=[,;:.])\s+/)) {
    const next = out ? `${out} ${clause}` : clause;
    if (clean(next).length > max) break;
    out = next;
  }
  if (out) return clean(out);
  let words = '';
  for (const w of text.split(/\s+/)) {
    const next = words ? `${words} ${w}` : w;
    if (next.length > max) break;
    words = next;
  }
  // don't end a line on a dangling small word
  return clean(words.replace(/\s+(a|an|the|and|or|of|to|in|on|for|with|where|that|your)$/i, ''));
}

async function panelImage(src: ImageMetadata, alt: string, width = 960): Promise<PanelImage> {
  const img = await getImage({ src, width, format: 'webp' });
  return {
    src: img.src,
    alt,
    width: Number(img.attributes.width ?? width),
    height: Number(img.attributes.height ?? Math.round((width * src.height) / src.width)),
  };
}

/** Flatten a collection entry into the panel shape, with optimized image URLs. */
export async function toPanel(entry: ProjectEntry): Promise<PanelProject> {
  const d = entry.data;
  const first = d.screenshots[0];
  const poster = first ? await panelImage(d.thumb ?? first.src, first.alt) : undefined;
  const shots: PanelShot[] = await Promise.all(
    d.screenshots.slice(0, 4).map(async (s) => ({
      ...(await panelImage(s.src, s.alt, 1280)),
      thumb: (await getImage({ src: s.src, width: 240, format: 'webp' })).src,
      caption: s.caption,
    })),
  );
  return {
    slug: entry.id,
    title: d.title,
    order: d.order,
    tier: d.tier,
    pitch: d.pitch,
    blurb: d.blurb ?? oneLine(d.pitch),
    role: d.role,
    crew: d.team ?? 'Solo',
    hardPart: d.hardPart,
    stack: d.stack,
    nets: netsForStack(d.stack),
    status: d.status,
    updated: d.updated ? isoDate(d.updated) : undefined,
    team: d.team,
    repo: d.repo,
    privateNote: d.privateNote && (d.video ? `${d.privateNote}, watch the demo` : d.privateNote),
    video: d.video,
    poster,
    shots,
    caseUrl: `/projects/${entry.id}/`,
    contactHref: mailTo(d.title),
  };
}
