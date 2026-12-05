import { byDate, groupResponses } from './grouping';
import { catchExportScores, gesExportScores, natgenExportScores } from './scores';
import { has, type GroupingStrategy, type ScienceActivity, type ScienceResponse } from './types';

/**
 * Export of responses: port of details.component.ts#exportResponses (single activity, with "ID" column)
 * and activity-list / main-screen #exportActivities (several activities, without "ID").
 *
 * Layouts:
 *  - 'legacy': identical headers to OPPORTUNITY 1.x, including the duplicated "Pre_Submission" /
 *    "Pre_Difficulty" / "Post_…" columns shared by GES (1 session), CATCH and NATGEN. As in the original,
 *    duplicated columns hold the value written LAST (GES → CATCH → NATGEN, chronologically).
 *  - 'unambiguous': same columns and order, but CATCH and NATGEN submission/difficulty columns are renamed
 *    to Pre_C_* / Post_C_* and Pre_N_* / Post_N_* so that every column name is unique (proposal D-05).
 */
export type ExportLayout = 'legacy' | 'unambiguous';

export interface ExportOptions {
  scope: 'activity' | 'activities';
  layout: ExportLayout;
  grouping: GroupingStrategy;
}

export interface ExportTable {
  headers: string[];
  rows: (string | number)[][];
}

export interface ActivityWithResponses {
  activity: ScienceActivity;
  responses: readonly ScienceResponse[];
}

const BASE_HEADERS = [
  'Activity Name', 'Identifier', 'Language', 'Gender', 'Birth Country', 'Birth Date',
  "Father's birth country", "Mother's birth country", "Mother's Tongue",
];

function headersFor(studies: { ges: boolean; catch: boolean; natgen: boolean }, maxSessions: number, scope: ExportOptions['scope'], layout: ExportLayout): string[] {
  const study: string[] = [];
  const isSingleGES = maxSessions === 1;
  if (studies.ges) {
    for (let s = 1; s <= maxSessions; s++) {
      for (const isPre of [true, false]) {
        const prefix = isSingleGES ? (isPre ? 'Pre_' : 'Post_') : isPre ? `Pre_${s}_` : `Post_${s}_`;
        const prefixG = isSingleGES ? (isPre ? 'Pre_G_' : 'Post_G_') : isPre ? `Pre_G_${s}_` : `Post_G_${s}_`;
        study.push(`${prefix}Submission`, `${prefix}Difficulty`, `${prefix}Joy`, `${prefix}Rej`, `${prefix}Sad`, `${prefix}Ang`, `${prefix}Fea`, `${prefix}Observations`, `${prefixG}POEM`, `${prefixG}NEEM`);
      }
    }
  }
  const tag = (p: string, t: 'C' | 'N') => (layout === 'unambiguous' ? `${p}${t}_` : p);
  if (studies.catch) {
    for (const p of ['Pre_', 'Post_']) {
      study.push(`${tag(p, 'C')}Submission`, `${tag(p, 'C')}Difficulty`);
      for (let i = 1; i <= 19; i++) study.push(`${p}CATCH_${i}`);
      study.push(`${p}F1_C_POINAT`, `${p}F2_C_NEINAT`, `${p}F3_C_SOCO`, `${p}F4_C_BEHE`);
    }
  }
  if (studies.natgen) {
    for (const p of ['Pre_', 'Post_']) {
      study.push(`${tag(p, 'N')}Submission`, `${tag(p, 'N')}Difficulty`);
      for (let i = 1; i <= 15; i++) study.push(`${p}NATGEN_${i}`);
      study.push(`${p}F1_N_SEBE`, `${p}F2_N_SEEM`, `${p}F3_N_EGAT`);
    }
  }
  return [...(scope === 'activity' ? ['ID'] : []), ...BASE_HEADERS, ...study];
}

export function buildExport(items: readonly ActivityWithResponses[], options: ExportOptions): ExportTable {
  const studies = { ges: false, catch: false, natgen: false };
  let maxSessions = 1;
  for (const { activity } of items) {
    if (options.scope === 'activity') maxSessions = activity.sessions || 1;
    else if (activity.sessions > maxSessions) maxSessions = activity.sessions;
    if (activity.studyObjects.includes('GES')) studies.ges = true;
    if (activity.studyObjects.includes('social_inclusion')) studies.catch = true;
    if (activity.studyObjects.includes('gender_inequality')) studies.natgen = true;
  }
  const headers = headersFor(studies, maxSessions, options.scope, options.layout);
  const isSingleGES = maxSessions === 1;
  const rows: (string | number)[][] = [];

  for (const { activity, responses } of items) {
    for (const group of groupResponses(responses, options.grouping).values()) {
      const sorted = byDate(group);
      const first = sorted[0]!;
      const row: Record<string, string | number> = {
        ID: first.id,
        'Activity Name': activity.name,
        Identifier: first.code.toLowerCase(),
        Language: first.lang,
        Gender: first.gender,
        'Birth Country': first.birthCountry.toLowerCase(),
        'Birth Date': first.birthDate,
        "Father's birth country": first.fatherBirthCountry.toLowerCase(),
        "Mother's birth country": first.motherBirthCountry.toLowerCase(),
        "Mother's Tongue": first.motherTongue.toLowerCase(),
      };
      const counts = { GES: 0, CATCH: 0, NATGEN: 0 };
      for (const res of sorted) {
        if (has(res.ges)) {
          counts.GES++;
          // NB: original uses activity.sessions (not `|| 1`) here.
          if (counts.GES <= 2 * activity.sessions) {
            const s = Math.ceil(counts.GES / 2);
            const isPre = counts.GES % 2 === 1;
            const prefix = isSingleGES ? (isPre ? 'Pre_' : 'Post_') : isPre ? `Pre_${s}_` : `Post_${s}_`;
            const prefixG = isSingleGES ? (isPre ? 'Pre_G_' : 'Post_G_') : isPre ? `Pre_G_${s}_` : `Post_G_${s}_`;
            const g = gesExportScores(res.ges);
            row[`${prefix}Submission`] = res.submittedAt;
            row[`${prefix}Difficulty`] = res.difficulty;
            row[`${prefix}Joy`] = g.Joy;
            row[`${prefix}Rej`] = g.Rej;
            row[`${prefix}Sad`] = g.Sad;
            row[`${prefix}Ang`] = g.Ang;
            row[`${prefix}Fea`] = g.Fea;
            row[`${prefix}Observations`] = res.gesObservations ?? '';
            row[`${prefixG}POEM`] = g.POEM;
            row[`${prefixG}NEEM`] = g.NEEM;
          }
        }
        if (has(res.catch)) {
          counts.CATCH++;
          if (counts.CATCH <= 2) {
            const p = counts.CATCH % 2 === 1 ? 'Pre_' : 'Post_';
            const t = options.layout === 'unambiguous' ? `${p}C_` : p;
            row[`${t}Submission`] = res.submittedAt;
            row[`${t}Difficulty`] = res.difficulty;
            res.catch.forEach((v, i) => (row[`${p}CATCH_${i + 1}`] = Number(v) + 1));
            Object.entries(catchExportScores(res.catch)).forEach(([k, v]) => (row[`${p}${k}`] = v));
          }
        }
        if (has(res.natgen)) {
          counts.NATGEN++;
          if (counts.NATGEN <= 2) {
            const p = counts.NATGEN % 2 === 1 ? 'Pre_' : 'Post_';
            const t = options.layout === 'unambiguous' ? `${p}N_` : p;
            row[`${t}Submission`] = res.submittedAt;
            row[`${t}Difficulty`] = res.difficulty;
            res.natgen.forEach((v, i) => (row[`${p}NATGEN_${i + 1}`] = Number(v) + 1));
            Object.entries(natgenExportScores(res.natgen)).forEach(([k, v]) => (row[`${p}${k}`] = v));
          }
        }
      }
      rows.push(headers.map((h) => row[h] ?? ''));
    }
  }
  return { headers, rows };
}

/** CSV with ';' separator (as the original). Fields are quoted only when needed (technical fix, D-06). */
export function toCsv(table: ExportTable, { bom = true }: { bom?: boolean } = {}): string {
  const cell = (v: string | number) => {
    const s = String(v);
    return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [table.headers, ...table.rows].map((r) => r.map(cell).join(';'));
  return (bom ? '﻿' : '') + lines.join('\n');
}

/** Returns header names that occur more than once (detects the D-05 collision). */
export function duplicatedHeaders(headers: readonly string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const h of headers) (seen.has(h) ? dup : seen).add(h);
  return [...dup];
}
