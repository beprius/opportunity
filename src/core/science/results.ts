import { byDate, groupResponses } from './grouping';
import { catchChartScores, gesScores, natgenChartScores } from './scores';
import { has, type GroupingStrategy, type ScienceResponse } from './types';

/** Fraction of single-response participants above which an instrument is treated as "POST only". */
export const LEGACY_POST_ONLY_THRESHOLD = 0.8;

export interface ResultsOptions {
  grouping: GroupingStrategy;
  postOnlyThreshold: number;
}

export const DEFAULT_RESULTS_OPTIONS: ResultsOptions = { grouping: 'participant', postOnlyThreshold: LEGACY_POST_ONLY_THRESHOLD };

export interface InclusionTrace {
  responseId: string;
  instrument: 'GES' | 'CATCH' | 'NATGEN';
  phase: 'PRE' | 'POST';
}

export interface ActivityResults {
  ges: { D1pre: number; D1post: number; D2pre: number; D2post: number; Epre: number[]; Epost: number[]; preCount: number; postCount: number; n: number; postOnly: boolean };
  catch: { pre: number[]; post: number[]; preCount: number; postCount: number; n: number; postOnly: boolean };
  natgen: { pre: number[]; post: number[]; preCount: number; postCount: number; n: number; postOnly: boolean };
  participants: number;
  included: InclusionTrace[];
}

/**
 * Port of ResultDetailsComponent.ngOnInit (result-details.component.ts:276-577): charts and PDF report.
 *
 *  1. Group by participant.
 *  2. "POST only" mode for an instrument when ≥ 80 % of participants having that instrument have exactly ONE
 *     submission of it. In that mode, single submissions count as POST.
 *  3. CATCH / NATGEN: first chronological submission = PRE, the LAST one = POST (intermediate ones are
 *     overwritten). Outside POST-only mode only participants with PRE and POST are included.
 *  4. GES: all GES submissions in order; if the count is odd, the last one is dropped (unless POST-only mode and
 *     exactly 1). Even positions → PRE, odd positions → POST. No session limit.
 *  5. Dimension values: per participant means (scores.ts chart family), averaged over included submissions.
 *  N (shown as "N = …") = preCount + postCount.
 */
export function computeActivityResults(responses: readonly ScienceResponse[], options: ResultsOptions = DEFAULT_RESULTS_OPTIONS): ActivityResults {
  const groups = [...groupResponses(responses, options.grouping).values()];
  const included: InclusionTrace[] = [];

  const singleRatio = (pick: (r: ScienceResponse) => boolean) => {
    let single = 0;
    let total = 0;
    for (const g of groups) {
      const c = g.filter(pick).length;
      if (c > 0) {
        total++;
        if (c === 1) single++;
      }
    }
    return total > 0 && single / total >= options.postOnlyThreshold;
  };
  const gesPostOnly = singleRatio((r) => has(r.ges));
  const catchPostOnly = singleRatio((r) => has(r.catch));
  const natgenPostOnly = singleRatio((r) => has(r.natgen));

  const ges = { D1pre: 0, D1post: 0, D2pre: 0, D2post: 0, Epre: [0, 0, 0, 0, 0], Epost: [0, 0, 0, 0, 0], preCount: 0, postCount: 0 };
  const cat = { pre: [0, 0, 0, 0], post: [0, 0, 0, 0], preCount: 0, postCount: 0 };
  const nat = { pre: [0, 0, 0], post: [0, 0, 0], preCount: 0, postCount: 0 };

  for (const group of groups) {
    const sorted = byDate(group);
    let preC: ScienceResponse | undefined;
    let postC: ScienceResponse | undefined;
    let preN: ScienceResponse | undefined;
    let postN: ScienceResponse | undefined;
    const catchCount = sorted.filter((r) => has(r.catch)).length;
    const natgenCount = sorted.filter((r) => has(r.natgen)).length;
    let gesList: ScienceResponse[] = [];
    for (const r of sorted) {
      if (has(r.catch)) {
        if (catchPostOnly && catchCount === 1) postC = r;
        else if (preC === undefined) preC = r;
        else postC = r;
      }
      if (has(r.natgen)) {
        if (natgenPostOnly && natgenCount === 1) postN = r;
        else if (preN === undefined) preN = r;
        else postN = r;
      }
      if (has(r.ges)) gesList.push(r);
    }
    if (gesList.length % 2 && !(gesPostOnly && gesList.length === 1)) gesList = gesList.slice(0, -1);

    // GES
    const addGes = (r: ScienceResponse, phase: 'PRE' | 'POST') => {
      const s = gesScores(r.ges!);
      if (phase === 'PRE') {
        ges.D1pre += s.D1; ges.D2pre += s.D2; s.E.forEach((v, i) => (ges.Epre[i]! += v)); ges.preCount++;
      } else {
        ges.D1post += s.D1; ges.D2post += s.D2; s.E.forEach((v, i) => (ges.Epost[i]! += v)); ges.postCount++;
      }
      included.push({ responseId: r.id, instrument: 'GES', phase });
    };
    if (gesPostOnly && gesList.length === 1) addGes(gesList[0]!, 'POST');
    else gesList.forEach((r, i) => addGes(r, i % 2 === 0 ? 'PRE' : 'POST'));

    // CATCH
    if (catchPostOnly || (preC && postC)) {
      if (preC) {
        const s = catchChartScores(preC.catch!);
        [s.D1, s.D2, s.D3, s.D4].forEach((v, i) => (cat.pre[i]! += v));
        cat.preCount++;
        included.push({ responseId: preC.id, instrument: 'CATCH', phase: 'PRE' });
      }
      if (postC) {
        const s = catchChartScores(postC.catch!);
        [s.D1, s.D2, s.D3, s.D4].forEach((v, i) => (cat.post[i]! += v));
        cat.postCount++;
        included.push({ responseId: postC.id, instrument: 'CATCH', phase: 'POST' });
      }
    }
    // NATGEN
    if (natgenPostOnly || (preN && postN)) {
      if (preN) {
        const s = natgenChartScores(preN.natgen!);
        [s.D1, s.D2, s.D3].forEach((v, i) => (nat.pre[i]! += v));
        nat.preCount++;
        included.push({ responseId: preN.id, instrument: 'NATGEN', phase: 'PRE' });
      }
      if (postN) {
        const s = natgenChartScores(postN.natgen!);
        [s.D1, s.D2, s.D3].forEach((v, i) => (nat.post[i]! += v));
        nat.postCount++;
        included.push({ responseId: postN.id, instrument: 'NATGEN', phase: 'POST' });
      }
    }
  }

  const div = (v: number, n: number) => (n ? v / n : 0);
  return {
    ges: {
      D1pre: div(ges.D1pre, ges.preCount), D1post: div(ges.D1post, ges.postCount),
      D2pre: div(ges.D2pre, ges.preCount), D2post: div(ges.D2post, ges.postCount),
      Epre: ges.Epre.map((v) => div(v, ges.preCount)), Epost: ges.Epost.map((v) => div(v, ges.postCount)),
      preCount: ges.preCount, postCount: ges.postCount, n: ges.preCount + ges.postCount, postOnly: gesPostOnly,
    },
    catch: {
      pre: cat.pre.map((v) => div(v, cat.preCount)), post: cat.post.map((v) => div(v, cat.postCount)),
      preCount: cat.preCount, postCount: cat.postCount, n: cat.preCount + cat.postCount, postOnly: catchPostOnly,
    },
    natgen: {
      pre: nat.pre.map((v) => div(v, nat.preCount)), post: nat.post.map((v) => div(v, nat.postCount)),
      preCount: nat.preCount, postCount: nat.postCount, n: nat.preCount + nat.postCount, postOnly: natgenPostOnly,
    },
    participants: groups.length,
    included,
  };
}
