import { INSTRUMENTS, type InstrumentId, type StudyType } from '@/core/questionnaires/instruments';
import { ageGroupFor, contextVariantFor, legacyAge, type ItemVariant } from '@/core/questionnaires/variants';
import type { SubmissionPayload } from '@/domain/types';

export type StepId = 'language' | 'identification' | 'personal' | 'CATCH' | 'NATGEN' | 'GES' | 'difficulty';

export interface Personal {
  gender: string;
  birthCountry: string;
  fatherBirthCountry: string;
  motherBirthCountry: string;
  motherTongue: string;
}

export interface Answers {
  CATCH: (number | null)[];
  NATGEN: (number | null)[];
  GES: (number | null)[];
  gesObservations: string;
}

export interface FlowState {
  lang: string;
  code: string;
  birth: { day: number | null; month: number | null; year: number | null };
  known: boolean | null;
  personal: Personal;
  answers: Answers;
  difficulty: number | null;
  /** Generated once per questionnaire fill; makes re-sending idempotent (no duplicate responses). */
  clientSubmissionId: string;
}

export const emptyAnswers = (): Answers => ({
  CATCH: Array<number | null>(INSTRUMENTS.CATCH.itemCount).fill(null),
  NATGEN: Array<number | null>(INSTRUMENTS.NATGEN.itemCount).fill(null),
  GES: Array<number | null>(INSTRUMENTS.GES.itemCount).fill(null),
  gesObservations: '',
});

export function newSubmissionId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  // RFC 4122 v4 fallback
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function initialState(lang: string): FlowState {
  return {
    lang, code: '', birth: { day: null, month: null, year: null }, known: null,
    personal: { gender: '', birthCountry: '', fatherBirthCountry: '', motherBirthCountry: '', motherTongue: '' },
    answers: emptyAnswers(), difficulty: null, clientSubmissionId: newSubmissionId(),
  };
}

/** Steps shown, in the original order. The personal step is skipped for returning participants. */
export function stepsFor(instruments: readonly InstrumentId[], known: boolean | null): StepId[] {
  const s: StepId[] = ['language', 'identification'];
  if (known !== true) s.push('personal');
  if (instruments.includes('CATCH')) s.push('CATCH');
  if (instruments.includes('NATGEN')) s.push('NATGEN');
  if (instruments.includes('GES')) s.push('GES');
  s.push('difficulty');
  return s;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO date (YYYY-MM-DD) of the selected birth date, or null if incomplete / impossible / in the future. */
export function birthIso(b: FlowState['birth'], today: Date = new Date()): string | null {
  if (b.day == null || b.month == null || b.year == null) return null;
  const d = new Date(Date.UTC(b.year, b.month - 1, b.day));
  if (d.getUTCFullYear() !== b.year || d.getUTCMonth() !== b.month - 1 || d.getUTCDate() !== b.day) return null;
  if (b.year < 1900) return null;
  const iso = `${b.year}-${pad(b.month)}-${pad(b.day)}`;
  const todayIso = today.toISOString().slice(0, 10);
  return iso > todayIso ? null : iso;
}

/** Normalised participant code: original lowercased the identifier and required exactly 4 characters. */
export function normaliseCode(code: string): string {
  return code.trim().toLowerCase();
}

export type IdentificationError = 'min_length' | 'birth_date';
export function validateIdentification(s: FlowState, today?: Date): IdentificationError[] {
  const errs: IdentificationError[] = [];
  if ([...normaliseCode(s.code)].length !== 4) errs.push('min_length');
  if (!birthIso(s.birth, today)) errs.push('birth_date');
  return errs;
}

export function validatePersonal(p: Personal): (keyof Personal)[] {
  const out: (keyof Personal)[] = [];
  if (!['male', 'female', 'nonbinary'].includes(p.gender)) out.push('gender');
  (['birthCountry', 'fatherBirthCountry', 'motherBirthCountry', 'motherTongue'] as const).forEach((k) => {
    const len = p[k].trim().length;
    if (len < 1 || len > 120) out.push(k);
  });
  return out;
}

/** Indexes (0-based) of unanswered items. */
export function missingItems(values: readonly (number | null)[]): number[] {
  return values.flatMap((v, i) => (v == null ? [i] : []));
}

export function itemVariantFor(birth: string, studyType: StudyType, now?: Date): ItemVariant {
  return { age: ageGroupFor(legacyAge(birth, now)), context: contextVariantFor(studyType) };
}

export function buildPayload(s: FlowState, instruments: readonly InstrumentId[]): SubmissionPayload {
  const birth = birthIso(s.birth);
  if (!birth || s.difficulty == null) throw new Error('incomplete');
  const p: SubmissionPayload = {
    client_submission_id: s.clientSubmissionId,
    code: normaliseCode(s.code),
    birth_date: birth,
    lang: s.lang,
    difficulty: s.difficulty,
  };
  if (!s.known) {
    p.gender = s.personal.gender;
    p.birth_country = s.personal.birthCountry.trim();
    p.father_birth_country = s.personal.fatherBirthCountry.trim();
    p.mother_birth_country = s.personal.motherBirthCountry.trim();
    p.mother_tongue = s.personal.motherTongue.trim();
  }
  const full = (arr: (number | null)[]) => {
    if (arr.some((v) => v == null)) throw new Error('incomplete');
    return arr as number[];
  };
  if (instruments.includes('CATCH')) p.catch = full(s.answers.CATCH);
  if (instruments.includes('NATGEN')) p.natgen = full(s.answers.NATGEN);
  if (instruments.includes('GES')) {
    p.ges = full(s.answers.GES);
    const obs = s.answers.gesObservations.trim();
    if (obs) p.ges_observations = obs;
  }
  return p;
}

/** Legacy link: /q/<24-hex Mongo ObjectId> (OPPORTUNITY 1.x QR codes already printed). */
export const isLegacyActivityId = (v: string) => /^[0-9a-f]{24}$/i.test(v);
export const isToken = (v: string) => /^[0-9a-f]{32}$/.test(v);
