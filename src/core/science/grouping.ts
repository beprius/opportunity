import type { GroupingStrategy, ScienceResponse } from './types';

function dateParts(iso: string): { y: number; m: number; d: number; weekday: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) throw new Error(`Invalid ISO date ${iso}`);
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const weekday = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  return { y, m: mo, d, weekday };
}

/** Grouping key for a response according to the chosen strategy. */
export function groupingKey(r: ScienceResponse, strategy: GroupingStrategy): string {
  if (strategy === 'participant') return r.participantId;
  const p = dateParts(r.birthDate);
  if (strategy === 'legacy-details') {
    // details.component.ts:77 / :327 — identifier + getFullYear() + (getMonth()+1) + getDate()
    return `${r.code.toLowerCase()}${p.y}${p.m}${p.d}`;
  }
  // result-details.component.ts:280 — identifier + getFullYear() + getMonth() + getDay()
  return `${r.code}${p.y}${p.m - 1}${p.weekday}`;
}

/** Groups responses preserving input order inside each group and first-appearance order of groups. */
export function groupResponses(responses: readonly ScienceResponse[], strategy: GroupingStrategy): Map<string, ScienceResponse[]> {
  const groups = new Map<string, ScienceResponse[]>();
  for (const r of responses) {
    const key = groupingKey(r, strategy);
    const g = groups.get(key);
    if (g) g.push(r);
    else groups.set(key, [r]);
  }
  return groups;
}

/** Chronological, stable sort by submission time (original: +new Date(a.createdAt) - +new Date(b.createdAt)). */
export function byDate<T extends { submittedAt: string }>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
}
