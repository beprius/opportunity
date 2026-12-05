import type { ActivityContext, InstrumentId, StudyObject, StudyType } from './instruments';
import { INSTRUMENTS } from './instruments';

/**
 * Age used to choose the item variant. Exact port of questionnaire.component.ts#firstStepDone:
 *   timeDiff = |now - birth|; age = floor(timeDiff / 86400000 / 365.25)
 * The birth date is interpreted as midnight UTC (the original used the browser's local midnight;
 * difference ≤ 1 day, documented in SCIENTIFIC_VALIDATION.md §2.1).
 */
export function legacyAge(birthDateIso: string, now: Date = new Date()): number {
  const birth = Date.parse(`${birthDateIso}T00:00:00Z`);
  if (Number.isNaN(birth)) throw new Error(`Invalid birth date: ${birthDateIso}`);
  const timeDiff = Math.abs(now.getTime() - birth);
  return Math.floor(timeDiff / (1000 * 3600 * 24) / 365.25);
}

export type AgeGroup = 'young' | 'adult';
export type ContextVariant = 'sport' | 'games';

export interface ItemVariant {
  age: AgeGroup;
  context: ContextVariant;
}

/** Original rule: age <= 17 → YOUNG_ variants. */
export function ageGroupFor(age: number): AgeGroup {
  return age <= 17 ? 'young' : 'adult';
}

/** Original rule: studyType === 'traditional' → '_games' suffix. */
export function contextVariantFor(studyType: StudyType): ContextVariant {
  return studyType === 'traditional' ? 'games' : 'sport';
}

export function variantCode(v: ItemVariant): string {
  return `${v.age}-${v.context}`;
}

/**
 * Translation key of an item. Index is 0-based (storage position).
 * CATCH/NATGEN: `${YOUNG_?}${INSTR}_${n}${_games?}` (n = index + 1).
 * GES items are emotions and have no age/context variant (the original `gesString` was never used).
 */
export function itemKey(instrument: Exclude<InstrumentId, 'GES'>, index: number, v: ItemVariant): string {
  const def = INSTRUMENTS[instrument];
  if (index < 0 || index >= def.itemCount) throw new RangeError(`Item ${index} out of range for ${instrument}`);
  return `${v.age === 'young' ? 'YOUNG_' : ''}${instrument}_${index + 1}${v.context === 'games' ? '_games' : ''}`;
}

export function allItemKeys(instrument: Exclude<InstrumentId, 'GES'>, v: ItemVariant): string[] {
  return Array.from({ length: INSTRUMENTS[instrument].itemCount }, (_, i) => itemKey(instrument, i, v));
}

export interface LinkConfig {
  studyObjects: readonly StudyObject[];
  context: ActivityContext;
}

/**
 * Exact port of shouldEnableSecondLink() (details.component.ts / questionnaire.component.ts):
 * a second, GES-only link exists when the activity has GES plus CATCH and/or NATGEN
 * and the context is 'championship' or 'didactic'.
 */
export function hasSecondGesLink(a: LinkConfig): boolean {
  const hasCatchOrNatgen = a.studyObjects.includes('social_inclusion') || a.studyObjects.includes('gender_inequality');
  if (!hasCatchOrNatgen) return false;
  if (!a.studyObjects.includes('GES')) return false;
  return a.context === 'championship' || a.context === 'didactic';
}

export type LinkKind = 'main' | 'ges';

/** Instruments presented for a given link (original ngOnInit of QuestionnaireComponent). Order: CATCH, NATGEN, GES. */
export function instrumentsForLink(a: LinkConfig, kind: LinkKind): InstrumentId[] {
  const isSecond = kind === 'ges';
  const second = hasSecondGesLink(a);
  const out: InstrumentId[] = [];
  if (a.studyObjects.includes('social_inclusion') && !isSecond) out.push('CATCH');
  if (a.studyObjects.includes('gender_inequality') && !isSecond) out.push('NATGEN');
  if (a.studyObjects.includes('GES') && (!second || isSecond)) out.push('GES');
  return out;
}

/** Links that an activity exposes (details.component.html). */
export function linkKindsFor(a: LinkConfig): LinkKind[] {
  return hasSecondGesLink(a) ? ['main', 'ges'] : ['main'];
}
