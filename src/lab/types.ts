/** Serializable project data shared by the static pages and the 3D lab. */
export type PanelImage = { src: string; alt: string; width: number; height: number };

export type PanelShot = PanelImage & { thumb: string; caption?: string };

export type PanelProject = {
  slug: string;
  title: string;
  order: number;
  tier: 'front' | 'back';
  pitch: string;
  /** one line, 60 characters or fewer: frontmatter `blurb`, or the pitch cut at a clause */
  blurb: string;
  role: string;
  /** always present: the frontmatter `team`, or "Solo" */
  crew: string;
  hardPart: string;
  stack: string[];
  /** stack folded into nets (src/data/tech.ts): what a tech pin routes to */
  nets: string[];
  status?: string;
  /** ISO date (yyyy-mm-dd) */
  updated?: string;
  team?: string;
  repo?: string;
  /** "Code private", plus "watch the demo" when there is a video */
  privateNote?: string;
  video?: string;
  /** small-frame image: the frontmatter `thumb` crop, else the first screenshot */
  poster?: PanelImage;
  /** up to four screenshots for the die-zoom dialog, each with a small thumbnail */
  shots: PanelShot[];
  caseUrl: string;
  /** mailto: with the project name as the subject */
  contactHref: string;
};

export type LabProfile = {
  name: string;
  nameLines: [string, string];
  handle: string;
  headline: string;
  timezone: string;
  openTo: string;
  role: string;
  location: string;
  certification: string;
  aiStatement: string;
  bio: string | null;
  email: string | null;
  links: { key: string; label: string; href: string; placeholder: boolean; external: boolean }[];
};

export type LabData = { projects: PanelProject[]; profile: LabProfile };
