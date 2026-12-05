import { byDate, groupResponses } from './grouping';
import { has, type GroupingStrategy, type ScienceActivity, type ScienceResponse } from './types';

export type InstrumentKey = 'GES' | 'CATCH' | 'NATGEN';

export interface ResponseStatus {
  /** e.g. "PRE-S1", "POST", "PRE-S2, PRE", "DISCARDED" or "" */
  label: string;
  discarded: boolean;
  /** Per instrument phase actually assigned to this submission. */
  phases: Partial<Record<InstrumentKey, { phase: 'PRE' | 'POST'; session: number | null }>>;
}

/**
 * Port of details.component.ts#categorizeResponses (lines 110-183).
 * Rules per participant (chronological):
 *  - GES: n-th GES submission → session ceil(n/2), PRE if n odd, POST if even; n > 2·sessions → DISCARDED.
 *  - CATCH / NATGEN: 1st → PRE, 2nd → POST, 3rd and later → DISCARDED.
 *  - A submission is DISCARDED if any of its instruments is discarded.
 */
export function classifyForDetails(
  activity: Pick<ScienceActivity, 'sessions'>,
  responses: readonly ScienceResponse[],
  strategy: GroupingStrategy = 'participant',
): Map<string, ResponseStatus> {
  const out = new Map<string, ResponseStatus>();
  const maxSessions = activity.sessions || 1;
  for (const group of groupResponses(responses, strategy).values()) {
    const counts = { GES: 0, CATCH: 0, NATGEN: 0 };
    for (const res of byDate(group)) {
      const statuses = new Set<string>();
      const phases: ResponseStatus['phases'] = {};
      let discarded = false;
      if (has(res.ges)) {
        counts.GES++;
        if (counts.GES <= 2 * maxSessions) {
          const session = Math.ceil(counts.GES / 2);
          const phase = counts.GES % 2 === 1 ? 'PRE' : 'POST';
          statuses.add(`${phase}-S${session}`);
          phases.GES = { phase, session };
        } else discarded = true;
      }
      for (const k of ['CATCH', 'NATGEN'] as const) {
        const arr = k === 'CATCH' ? res.catch : res.natgen;
        if (!has(arr)) continue;
        counts[k]++;
        if (counts[k] <= 2) {
          const phase = counts[k] % 2 === 1 ? 'PRE' : 'POST';
          statuses.add(phase);
          phases[k] = { phase, session: null };
        } else discarded = true;
      }
      out.set(res.id, {
        label: discarded ? 'DISCARDED' : Array.from(statuses).join(', '),
        discarded,
        phases: discarded ? {} : phases,
      });
    }
  }
  return out;
}

/**
 * Port of details.component.ts#calculatePreAndPostMap + getPreAndPost (lines 73-108, 482-502):
 * for every instrument contained in a submission → 'OK' if the participant has ≥ 2 submissions of it.
 */
export function pairingStatus(
  responses: readonly ScienceResponse[],
  strategy: GroupingStrategy = 'participant',
): Map<string, Partial<Record<InstrumentKey, 'OK' | 'NOT OK'>>> {
  const out = new Map<string, Partial<Record<InstrumentKey, 'OK' | 'NOT OK'>>>();
  for (const group of groupResponses(responses, strategy).values()) {
    const c = { GES: 0, CATCH: 0, NATGEN: 0 };
    for (const r of group) {
      if (has(r.ges)) c.GES++;
      if (has(r.catch)) c.CATCH++;
      if (has(r.natgen)) c.NATGEN++;
    }
    for (const r of group) {
      const s: Partial<Record<InstrumentKey, 'OK' | 'NOT OK'>> = {};
      if (has(r.ges)) s.GES = c.GES >= 2 ? 'OK' : 'NOT OK';
      if (has(r.catch)) s.CATCH = c.CATCH >= 2 ? 'OK' : 'NOT OK';
      if (has(r.natgen)) s.NATGEN = c.NATGEN >= 2 ? 'OK' : 'NOT OK';
      out.set(r.id, s);
    }
  }
  return out;
}

export function instrumentsOf(r: ScienceResponse): InstrumentKey[] {
  const out: InstrumentKey[] = [];
  if (has(r.ges)) out.push('GES');
  if (has(r.catch)) out.push('CATCH');
  if (has(r.natgen)) out.push('NATGEN');
  return out;
}

/** Sorting of the details table: identifier (case-insensitive) then submission date. */
export function sortForDetailsTable<T extends ScienceResponse>(list: readonly T[]): T[] {
  return [...list].sort((a, b) => {
    const ia = a.code.toLowerCase();
    const ib = b.code.toLowerCase();
    if (ia < ib) return -1;
    if (ia > ib) return 1;
    return Date.parse(a.submittedAt) - Date.parse(b.submittedAt);
  });
}
