/**
 * Dimension formulas, kept exactly as in the original code. Two families exist in the original
 * application and they DO NOT coincide (see SCIENTIFIC_VALIDATION.md §4 and §5):
 *  - "chart" formulas (result-details.component.ts): per-participant MEANS, used in charts and PDF.
 *  - "export" formulas (details.component.ts / activity-list / main-screen): per-participant SUMS.
 * Inputs are the STORED codes (CATCH/NATGEN 0..4, GES 1..7).
 */

/** 1-based item numbers of each dimension. */
export const CATCH_DIMENSIONS = {
  D1: [12, 9, 7, 14], // Positive attitudes — F1_C_POINAT
  D2: [6, 2, 10, 15, 17], // Negative attitudes — F2_C_NEINAT
  D3: [3, 11, 13, 1, 18, 16], // Social cognition — F3_C_SOCO
  D4: [5, 19, 4, 8], // Helping behaviour — F4_C_BEHE
} as const;

export const NATGEN_DIMENSIONS = {
  D1: [5, 7, 9, 11, 13], // Sexist conduct — F1_N_SEBE
  D2: [1, 3, 6, 8, 14], // Physical differences — F2_N_SEEM
  D3: [2, 4, 10, 12, 15], // Equal opportunities — F3_N_EGAT
} as const;

/** Reverse-scored items per formula family (1-based). */
export const NATGEN_REVERSED = {
  chart: { items: [2], rule: '5 - (x + 1)' },
  export: { items: [13, 12, 15], rule: '6 - (x + 1)' },
} as const;

const at = (arr: readonly number[], item: number): number => {
  const v = arr[item - 1];
  if (v === undefined) throw new RangeError(`Missing item ${item}`);
  return Number(v);
};

// ---------- chart family (result-details.component.ts:415-511) ----------

export function catchChartScores(c: readonly number[]): { D1: number; D2: number; D3: number; D4: number } {
  const mean = (items: readonly number[]) => items.reduce((s, i) => s + (at(c, i) + 1) / items.length, 0);
  return { D1: mean(CATCH_DIMENSIONS.D1), D2: mean(CATCH_DIMENSIONS.D2), D3: mean(CATCH_DIMENSIONS.D3), D4: mean(CATCH_DIMENSIONS.D4) };
}

export function natgenChartScores(n: readonly number[]): { D1: number; D2: number; D3: number } {
  const v = (i: number) => at(n, i) + 1;
  const D1 = (v(5) + v(7) + v(9) + v(11) + v(13)) / 5;
  const D2 = (v(1) + v(3) + v(6) + v(8) + v(14)) / 5;
  // result-details.component.ts:484 — (5 - (x + 1)) / 5 for item 2; items 4, 10, 12, 15 direct.
  const D3 = (5 - v(2)) / 5 + v(4) / 5 + v(10) / 5 + v(12) / 5 + v(15) / 5;
  return { D1, D2, D3 };
}

/** GES: D1 = joy, D2 = mean of rejection, sadness, anger, fear. Values 1..7. */
export function gesScores(g: readonly number[]): { D1: number; D2: number; E: [number, number, number, number, number] } {
  const e = [at(g, 1), at(g, 2), at(g, 3), at(g, 4), at(g, 5)] as [number, number, number, number, number];
  return { D1: e[0], D2: e[1] / 4 + e[2] / 4 + e[3] / 4 + e[4] / 4, E: e };
}

// ---------- export family (details.component.ts:371-390) ----------

/** Missing items count as 0 (original `v(i)` helper). */
const ex = (arr: readonly number[] | null, item: number, offset: number): number => {
  const v = arr?.[item - 1];
  return v !== undefined && v !== null ? Number(v) + offset : 0;
};

export function catchExportScores(c: readonly number[] | null) {
  const v = (i: number) => ex(c, i, 1);
  return {
    F1_C_POINAT: v(7) + v(9) + v(12) + v(14),
    F2_C_NEINAT: v(2) + v(6) + v(10) + v(15) + v(17),
    F3_C_SOCO: v(1) + v(3) + v(11) + v(13) + v(16) + v(18),
    F4_C_BEHE: v(4) + v(5) + v(8) + v(19),
  };
}

export function natgenExportScores(n: readonly number[] | null) {
  const v = (i: number) => ex(n, i, 1);
  return {
    F1_N_SEBE: v(5) + v(7) + v(9) + v(11) + (6 - v(13)),
    F2_N_SEEM: v(1) + v(3) + v(6) + v(8) + v(14),
    F3_N_EGAT: v(2) + v(4) + v(10) + (6 - v(12)) + (6 - v(15)),
  };
}

export function gesExportScores(g: readonly number[] | null) {
  const v = (i: number) => ex(g, i, 0);
  return { Joy: v(1), Rej: v(2), Sad: v(3), Ang: v(4), Fea: v(5), POEM: v(1), NEEM: (v(2) + v(3) + v(4) + v(5)) / 4 };
}
