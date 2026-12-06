/**
 * Technologies as "nets": each one is a pin on the die, routed to every
 * project block that uses it. A project's stack is written for people
 * ("Laravel 12", "Gemini API"); nets fold those spellings together so one pin
 * finds every project. A stack item with no alias is its own net, so new
 * projects and technologies show up without touching this file.
 */
const ALIASES: Record<string, string[]> = {
  'laravel 12': ['Laravel'],
  'gemini api': ['Gemini'],
  sqflite: ['SQLite'],
  // a JavaFX app is a Java app
  javafx: ['JavaFX', 'Java'],
};

export function netsForStack(stack: string[]): string[] {
  const out: string[] = [];
  for (const item of stack) {
    for (const net of ALIASES[item.toLowerCase()] ?? [item]) if (!out.includes(net)) out.push(net);
  }
  return out;
}

/** Every net across the projects: the most shared first, then in project order. */
export function allNets(projects: { nets: string[] }[]): string[] {
  const count = new Map<string, number>();
  for (const p of projects) for (const n of p.nets) count.set(n, (count.get(n) ?? 0) + 1);
  const first = [...count.keys()];
  return [...first].sort((a, b) => count.get(b)! - count.get(a)! || first.indexOf(a) - first.indexOf(b));
}
