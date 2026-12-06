import { getCollection, type CollectionEntry } from 'astro:content';
import { getImage } from 'astro:assets';
import type { PanelProject } from '../lab/types';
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

/** Flatten a collection entry into the panel shape, with an optimized poster image URL. */
export async function toPanel(entry: ProjectEntry): Promise<PanelProject> {
  const d = entry.data;
  const first = d.screenshots[0];
  let poster: PanelProject['poster'];
  if (first) {
    const img = await getImage({ src: first.src, width: 960, format: 'webp' });
    poster = {
      src: img.src,
      alt: first.alt,
      width: Number(img.attributes.width ?? 960),
      height: Number(img.attributes.height ?? 540),
    };
  }
  return {
    slug: entry.id,
    title: d.title,
    order: d.order,
    tier: d.tier,
    pitch: d.pitch,
    role: d.role,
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
    caseUrl: `/projects/${entry.id}/`,
    contactHref: mailTo(d.title),
  };
}
