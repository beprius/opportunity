import { describe, expect, it } from 'vitest';
import { buildExport, classifyForDetails, computeActivityResults } from '..';
import type { ScienceActivity } from '../types';
import { oracleCategorize, oracleExportSingle, oracleResults } from './legacyOracle';
import { randomDataset, toLegacy } from './fixtures';

/**
 * Property-style equivalence tests: with the *legacy* grouping strategies, the new scientific module must
 * produce exactly the same output as the original algorithms (copied in legacyOracle.ts) on random data.
 */
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('equivalence with OPPORTUNITY 1.x algorithms', () => {
  it.each(SEEDS)('details classification (seed %i)', (seed) => {
    const data = randomDataset(seed);
    for (const sessions of [1, 2, 3]) {
      const ours = classifyForDetails({ sessions }, data, 'legacy-details');
      const theirs = oracleCategorize({ sessions }, data.map(toLegacy));
      for (const r of data) expect(ours.get(r.id)?.label, r.id).toBe(theirs.get(r.id));
    }
  });

  it.each(SEEDS.flatMap((s) => [[s, 0.45], [s, 0.95]]))('results / charts (seed %i, single probability %f)', (seed, single) => {
    const data = randomDataset(seed, 25, single);
    const ours = computeActivityResults(data, { grouping: 'legacy-results', postOnlyThreshold: 0.8 });
    const theirs = oracleResults(data.map(toLegacy));
    const close = (a: number[], b: number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 10));
    close([ours.ges.D1pre, ours.ges.D1post, ours.ges.D2pre, ours.ges.D2post], [theirs.ges.D1pre, theirs.ges.D1post, theirs.ges.D2pre, theirs.ges.D2post]);
    close(ours.ges.Epre, theirs.ges.Epre);
    close(ours.ges.Epost, theirs.ges.Epost);
    close(ours.catch.pre, theirs.catch.pre);
    close(ours.catch.post, theirs.catch.post);
    close(ours.natgen.pre, theirs.natgen.pre);
    close(ours.natgen.post, theirs.natgen.post);
    expect([ours.ges.n, ours.catch.n, ours.natgen.n]).toEqual([theirs.ges.n, theirs.catch.n, theirs.natgen.n]);
  });

  it.each(SEEDS)('single activity export, legacy layout (seed %i)', (seed) => {
    const data = randomDataset(seed);
    for (const [sessions, objects] of [
      [1, ['social_inclusion', 'gender_inequality', 'GES']],
      [3, ['GES', 'social_inclusion']],
      [2, ['gender_inequality']],
    ] as const) {
      const activity: ScienceActivity = { id: 'a1', name: 'Act', studyObjects: [...objects], studyType: 'sport', context: 'didactic', sessions };
      const ours = buildExport([{ activity, responses: data }], { scope: 'activity', layout: 'legacy', grouping: 'legacy-details' });
      const theirs = oracleExportSingle({ name: 'Act', studyObject: objects, sessions }, data.map(toLegacy));
      expect(ours.headers).toEqual(theirs.headers);
      // Birth Date intentionally differs in format (D-07): compare all other columns.
      const bd = ours.headers.indexOf('Birth Date');
      const strip = (rows: unknown[][]) => rows.map((r) => r.filter((_, i) => i !== bd));
      expect(strip(ours.rows)).toEqual(strip(theirs.data));
    }
  });
});
