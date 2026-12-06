/**
 * Everything personal lives here so it is easy to swap.
 *
 * PLACEHOLDERS: any field set to `null` below is not filled in yet:
 *   - resume    -> drop the PDF in /public (e.g. public/resume.pdf) and set '/resume.pdf'.
 *                  Until then the résumé pad is a "Résumé on request" email.
 * Demo videos are set per project (`video:` in src/content/projects/*.md).
 */
export const profile = {
  name: 'Pearl Kristian M. Gardose',
  /** The giant split name: solid first line, outlined second line. */
  nameLines: ['Pearl Kristian', 'M. Gardose'] as [string, string],
  handle: 'pgardose',
  headline: 'Full-stack developer who builds AI-powered tools.',
  /** Shown instead of a school name, on purpose. */
  role: 'Student developer',
  /** Current job, shown on the About page */
  currently: 'Part-time full-stack developer at NuvoraSolution',
  location: 'Philippines',
  /** IANA zone for the live local clock */
  clockZone: 'Asia/Manila',
  timezone: 'UTC+8, overlaps with APAC and US evenings.',
  openTo: 'Open to internships now, and junior or full-time roles. Philippines or remote/international.',
  bio:
    'Java-certified developer working toward full-stack and, after that, AI engineering. ' +
    'I build backends in Java, Python and PHP with an eye on scalable architecture, wire large language models into real applications, ' +
    "and I'm learning GPU architecture well enough to build one from scratch.",
  certification: 'Information Technology Specialist (ITS) in Java',
  workingOn: [
    { title: 'AI integration and LLMs', text: 'putting large language models into applications so they fit naturally' },
    { title: 'LLM optimization', text: 'fine-tuning and other techniques that make models faster and their output better' },
    { title: 'Prompt engineering', text: 'writing prompts that get reliable, useful results' },
    { title: 'Full-stack work', text: 'Laravel, Flask and Node.js on top of MySQL' },
    { title: 'Hardware', text: 'GPU architecture and design, FPGA programming, hardware optimization, and how hardware acceleration can speed up AI' },
  ],
  headedTo: [
    'I want to become an AI engineer who connects traditional software development with modern AI systems. That means mastering AI/ML properly and building intelligent tools that solve real problems, from the application down to the hardware it runs on.',
    'What drives me: always learning something new, building practical fixes for real problems, pushing past the line between software and hardware, and working with other developers and engineers who like the same things.',
  ],
  /** The GPU-from-scratch roadmap, in order. */
  roadmap: [
    { step: 'Digital logic and HDL fundamentals', status: 'in progress' as const },
    { step: 'ALU and register file on an FPGA' },
    { step: 'A single shader core with its own instruction set' },
    { step: 'Memory controller and cache' },
    { step: 'Multiple cores with a warp scheduler' },
    { step: 'A matrix multiply, end to end' },
  ] as { step: string; status?: 'in progress' }[],
  stack: {
    languages: ['Java', 'Python', 'JavaScript', 'TypeScript', 'PHP', 'C', 'C++', 'Dart', 'x86 assembly (TASM)'],
    frameworks: ['Laravel', 'Flask', 'Node.js', 'React', 'Flutter', 'MySQL', 'SQLite'],
  },
  collaborate: 'Open to collaborating with anyone working on AI systems or hardware.',
  tools: ['Windows', 'PowerShell', 'VS Code'],
  aiStatement: 'I write my code myself, and sometimes use AI as a tool when I need help.',
  github: 'https://github.com/pgardose',
  email: 'pearlkristiangardose@gmail.com' as string | null,
  linkedin: 'https://www.linkedin.com/in/pgardose' as string | null,

  // ---- placeholders: replace these ----
  resume: null as string | null,
};

export type ContactLink = {
  key: 'resume' | 'github' | 'email' | 'linkedin';
  label: string;
  href: string;
  placeholder: boolean;
  external: boolean;
};

/** A mailto: link to me with a subject line, or the About page's contact section if there's no email. */
export function mailTo(subject?: string): string {
  if (!profile.email) return '/about/#contact';
  return `mailto:${profile.email}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}

/**
 * The four contact buttons, always one click away. With a résumé PDF it is the
 * first pad; without one it is a "Résumé on request" email and comes last.
 */
export function contactLinks(): ContactLink[] {
  const fallback = '/about/#contact';
  const resume: ContactLink = profile.resume
    ? { key: 'resume', label: 'Résumé', href: profile.resume, placeholder: false, external: false }
    : { key: 'resume', label: 'Résumé on request', href: mailTo('Résumé request'), placeholder: false, external: false };
  const rest: ContactLink[] = [
    {
      key: 'email',
      label: 'Email',
      href: mailTo(),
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
    { key: 'github', label: 'GitHub', href: profile.github, placeholder: false, external: true },
  ];
  return profile.resume ? [resume, ...rest] : [...rest, resume];
}
