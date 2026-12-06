/**
 * Everything personal lives here so it is easy to swap.
 *
 * PLACEHOLDERS: any field set to `null` below is not filled in yet. The site
 * shows it as a clearly marked placeholder until you replace it:
 *   - email     -> your address, e.g. 'name@example.com'
 *   - linkedin  -> full profile URL
 *   - resume    -> drop the PDF in /public (e.g. public/resume.pdf) and set '/resume.pdf'
 *   - bio       -> 2-3 lines about you
 * Demo videos are set per project (`video:` in src/content/projects/*.md).
 */
export const profile = {
  name: 'Pearl Kristian M. Gardose',
  handle: 'pgardose',
  headline: 'Full-stack developer who builds AI-powered tools.',
  school: 'University of the Immaculate Conception (UIC), College of Computer Studies',
  location: 'Philippines',
  timezone: 'UTC+8, overlaps with APAC and US evenings.',
  openTo: 'Open to internships now, and junior or full-time roles. Philippines or remote/international.',
  languages: ['TypeScript', 'JavaScript', 'PHP / Laravel', 'Java', 'Dart / Flutter'],
  tools: ['Windows', 'PowerShell', 'VS Code'],
  aiStatement: 'I write my code myself, and sometimes use AI as a tool when I need help.',
  github: 'https://github.com/pgardose',

  // ---- placeholders: replace these ----
  email: null as string | null,
  linkedin: null as string | null,
  resume: null as string | null,
  bio: null as string | null,
};

export type ContactLink = {
  key: 'resume' | 'github' | 'email' | 'linkedin';
  label: string;
  href: string;
  placeholder: boolean;
  external: boolean;
};

/** The four contact buttons, always one click away. Placeholders point at the About page's contact section. */
export function contactLinks(): ContactLink[] {
  const fallback = '/about/#contact';
  return [
    {
      key: 'resume',
      label: 'Résumé',
      href: profile.resume ?? '/about/#resume',
      placeholder: profile.resume === null,
      external: false,
    },
    { key: 'github', label: 'GitHub', href: profile.github, placeholder: false, external: true },
    {
      key: 'email',
      label: 'Email',
      href: profile.email ? `mailto:${profile.email}` : fallback,
      placeholder: profile.email === null,
      external: false,
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      href: profile.linkedin ?? fallback,
      placeholder: profile.linkedin === null,
      external: profile.linkedin !== null,
    },
  ];
}
