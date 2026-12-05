import { describe, expect, it } from 'vitest';
import {
  buildExport, catchChartScores, catchExportScores, classifyForDetails, computeActivityResults, duplicatedHeaders,
  gesExportScores, gesScores, groupingKey, natgenChartScores, natgenExportScores, pairingStatus, toCsv,
} from '..';
import type { ScienceActivity } from '../types';
import { resp } from './fixtures';

const C_ALL3 = Array(19).fill(2); // all "I can't decide" (code 2 → value 3)
const N_ALL3 = Array(15).fill(2);

describe('dimension formulas — numeric examples (SCIENTIFIC_VALIDATION.md §8)', () => {
  it('CATCH chart means and export sums', () => {
    const c = Array.from({ length: 19 }, (_, i) => i % 5); // items 1..19 → codes 0,1,2,3,4,0,...
    const chart = catchChartScores(c);
    // D1 items 12,9,7,14 → codes 1,3,1,3 → values 2,4,2,4 → mean 3
    expect(chart.D1).toBeCloseTo(3);
    const ex = catchExportScores(c);
    expect(ex.F1_C_POINAT).toBe(12);
    expect(ex.F2_C_NEINAT).toBe(2 + 1 + 5 + 5 + 2); // items 2,6,10,15,17 → codes 1,0,4,4,1 → +1
    expect(catchChartScores(C_ALL3)).toEqual({ D1: 3, D2: 3, D3: 3, D4: 3 });
  });

  it('NATGEN: charts invert item 2 with 5-x; exports invert 12, 13, 15 with 6-x (discrepancy D-01)', () => {
    const allMax = Array(15).fill(4); // every item = 5 (strongly agree)
    const chart = natgenChartScores(allMax);
    expect(chart.D1).toBe(5);
    expect(chart.D3).toBeCloseTo((0 + 5 + 5 + 5 + 5) / 5); // 4
    const ex = natgenExportScores(allMax);
    expect(ex.F1_N_SEBE).toBe(5 + 5 + 5 + 5 + 1);
    expect(ex.F3_N_EGAT).toBe(5 + 5 + 5 + 1 + 1);
    expect(natgenChartScores(N_ALL3).D3).toBeCloseTo((2 + 3 * 4) / 5);
  });

  it('GES positive / negative emotions', () => {
    expect(gesScores([7, 1, 2, 3, 4])).toEqual({ D1: 7, D2: 2.5, E: [7, 1, 2, 3, 4] });
    expect(gesExportScores([7, 1, 2, 3, 4])).toMatchObject({ POEM: 7, NEEM: 2.5 });
    expect(gesExportScores(null)).toMatchObject({ Joy: 0, NEEM: 0 });
  });
});

describe('grouping strategies', () => {
  it('legacy-results key uses the weekday (getDay bug, D-02)', () => {
    // 2010-03-01 and 2010-03-08 are both Mondays → same legacy key, different participants.
    const a = resp({ code: 'leme', birthDate: '2010-03-01', submittedAt: '2024-01-01T10:00:00Z' });
    const b = resp({ code: 'leme', birthDate: '2010-03-08', submittedAt: '2024-01-02T10:00:00Z' });
    expect(groupingKey(a, 'legacy-results')).toBe(groupingKey(b, 'legacy-results'));
    expect(groupingKey(a, 'participant')).not.toBe(groupingKey(b, 'participant'));
  });
  it('legacy-details key collides 2010-01-12 with 2010-11-02 (no zero padding, D-03)', () => {
    const a = resp({ code: 'leme', birthDate: '2010-01-12', submittedAt: '2024-01-01T10:00:00Z' });
    const b = resp({ code: 'leme', birthDate: '2010-11-02', submittedAt: '2024-01-02T10:00:00Z' });
    expect(groupingKey(a, 'legacy-details')).toBe(groupingKey(b, 'legacy-details'));
  });
});

describe('PRE / POST classification (details screen)', () => {
  const p = { code: 'abcd', birthDate: '2011-05-05' };
  it('GES in 2 sessions + discard beyond 2·sessions; CATCH third is discarded', () => {
    const list = [
      resp({ ...p, id: 'g1', submittedAt: '2024-01-01T09:00:00Z', ges: [1, 1, 1, 1, 1], catch: C_ALL3 }),
      resp({ ...p, id: 'g2', submittedAt: '2024-01-01T11:00:00Z', ges: [2, 2, 2, 2, 2] }),
      resp({ ...p, id: 'g3', submittedAt: '2024-01-08T09:00:00Z', ges: [3, 3, 3, 3, 3] }),
      resp({ ...p, id: 'g4', submittedAt: '2024-01-08T11:00:00Z', ges: [4, 4, 4, 4, 4], catch: C_ALL3 }),
      resp({ ...p, id: 'g5', submittedAt: '2024-01-09T11:00:00Z', ges: [4, 4, 4, 4, 4] }),
      resp({ ...p, id: 'c3', submittedAt: '2024-01-10T11:00:00Z', catch: C_ALL3 }),
    ];
    const s = classifyForDetails({ sessions: 2 }, list);
    expect(s.get('g1')!.label).toBe('PRE-S1, PRE');
    expect(s.get('g2')!.label).toBe('POST-S1');
    expect(s.get('g3')!.label).toBe('PRE-S2');
    expect(s.get('g4')!.label).toBe('POST-S2, POST');
    expect(s.get('g5')!.label).toBe('DISCARDED');
    expect(s.get('c3')!.label).toBe('DISCARDED');
    const pairing = pairingStatus(list);
    expect(pairing.get('g1')).toEqual({ GES: 'OK', CATCH: 'OK' });
  });
  it('a single response is PRE in the details screen and NOT OK', () => {
    const r = resp({ ...p, id: 'x', submittedAt: '2024-01-01T09:00:00Z', natgen: N_ALL3 });
    expect(classifyForDetails({ sessions: 1 }, [r]).get('x')!.label).toBe('PRE');
    expect(pairingStatus([r]).get('x')).toEqual({ NATGEN: 'NOT OK' });
  });
});

describe('results screen rules', () => {
  it('≥ 80 % single responses → POST-only mode (single response counted as POST)', () => {
    const list = Array.from({ length: 5 }, (_, i) =>
      resp({ code: `p00${i}`, birthDate: '2010-01-01', submittedAt: `2024-01-0${i + 1}T10:00:00Z`, ges: [5, 1, 1, 1, 1] }),
    );
    const r = computeActivityResults(list);
    expect(r.ges.postOnly).toBe(true);
    expect(r.ges.postCount).toBe(5);
    expect(r.ges.preCount).toBe(0);
    expect(r.ges.D1post).toBe(5);
  });
  it('below 80 % → unpaired CATCH responses are excluded and the LAST response is POST', () => {
    const a = { code: 'aaaa', birthDate: '2010-01-01' };
    const b = { code: 'bbbb', birthDate: '2010-01-01' };
    const low = Array(19).fill(0);
    const high = Array(19).fill(4);
    const list = [
      resp({ ...a, submittedAt: '2024-01-01T10:00:00Z', catch: low }),
      resp({ ...a, submittedAt: '2024-01-02T10:00:00Z', catch: C_ALL3 }),
      resp({ ...a, submittedAt: '2024-01-03T10:00:00Z', catch: high }),
      resp({ ...b, submittedAt: '2024-01-01T10:00:00Z', catch: high }),
    ];
    const r = computeActivityResults(list);
    expect(r.catch.postOnly).toBe(false); // 1 of 2 single = 50 %
    expect(r.catch.preCount).toBe(1);
    expect(r.catch.post[0]).toBe(5); // third response, not the second
    expect(r.catch.pre[0]).toBe(1);
    expect(r.catch.n).toBe(2);
  });
  it('odd number of GES responses: the last one is dropped', () => {
    const a = { code: 'aaaa', birthDate: '2010-01-01' };
    const list = [1, 2, 3].map((d) => resp({ ...a, submittedAt: `2024-01-0${d}T10:00:00Z`, ges: [d, d, d, d, d] }));
    const extra = resp({ code: 'bbbb', birthDate: '2010-01-01', submittedAt: '2024-01-01T10:00:00Z', ges: [7, 7, 7, 7, 7] });
    const extra2 = resp({ code: 'bbbb', birthDate: '2010-01-01', submittedAt: '2024-01-02T10:00:00Z', ges: [7, 7, 7, 7, 7] });
    const r = computeActivityResults([...list, extra, extra2]);
    expect(r.ges.postOnly).toBe(false);
    expect(r.ges.preCount).toBe(2);
    expect(r.ges.D1pre).toBe((1 + 7) / 2);
    expect(r.ges.D1post).toBe((2 + 7) / 2);
  });
});

describe('export', () => {
  const activity: ScienceActivity = { id: 'a', name: 'Futbol; mixt', studyObjects: ['social_inclusion', 'gender_inequality', 'GES'], studyType: 'sport', context: 'festival', sessions: 1 };
  const p = { code: 'ABCD', birthDate: '2010-02-03' };
  const list = [
    resp({ ...p, id: 'r1', submittedAt: '2024-01-01T10:00:00.000Z', ges: [1, 2, 3, 4, 5], catch: C_ALL3, natgen: N_ALL3, difficulty: 0, gesObservations: 'molt "bé"; sí' }),
    resp({ ...p, id: 'r2', submittedAt: '2024-02-01T10:00:00.000Z', catch: C_ALL3, difficulty: 3 }),
  ];
  it('legacy layout reproduces duplicated Pre_Submission columns (D-05)', () => {
    const t = buildExport([{ activity, responses: list }], { scope: 'activity', layout: 'legacy', grouping: 'participant' });
    expect(duplicatedHeaders(t.headers)).toEqual(['Pre_Submission', 'Pre_Difficulty', 'Post_Submission', 'Post_Difficulty']);
    const row = t.rows[0]!;
    expect(row[t.headers.indexOf('Identifier')]).toBe('abcd');
    expect(row[t.headers.indexOf('Pre_CATCH_1')]).toBe(3);
    expect(row[t.headers.indexOf('Post_F1_C_POINAT')]).toBe(12);
    // Value written last (NATGEN of r1) wins in every duplicated Pre_Difficulty column.
    t.headers.forEach((h, i) => h === 'Pre_Difficulty' && expect(row[i]).toBe(0));
  });
  it('unambiguous layout has unique headers and keeps the order', () => {
    const t = buildExport([{ activity, responses: list }], { scope: 'activity', layout: 'unambiguous', grouping: 'participant' });
    expect(duplicatedHeaders(t.headers)).toEqual([]);
    const row = t.rows[0]!;
    expect(row[t.headers.indexOf('Post_C_Difficulty')]).toBe(3);
    expect(row[t.headers.indexOf('Post_N_Difficulty')]).toBe('');
  });
  it('multi-activity export has no ID column and uses max sessions', () => {
    const a2 = { ...activity, id: 'b', studyObjects: ['GES' as const], sessions: 3 };
    const t = buildExport([{ activity, responses: list }, { activity: a2, responses: [] }], { scope: 'activities', layout: 'legacy', grouping: 'participant' });
    expect(t.headers[0]).toBe('Activity Name');
    expect(t.headers).toContain('Pre_3_Joy');
    expect(t.headers).toContain('Post_G_3_NEEM');
  });
  it('CSV quotes fields containing separators or quotes', () => {
    const t = buildExport([{ activity, responses: list }], { scope: 'activity', layout: 'legacy', grouping: 'participant' });
    const csv = toCsv(t, { bom: false });
    expect(csv).toContain('"Futbol; mixt"');
    expect(csv).toContain('"molt ""bé""; sí"');
    expect(csv.split('\n')).toHaveLength(2);
    expect(toCsv(t).startsWith('﻿')).toBe(true);
  });
});
