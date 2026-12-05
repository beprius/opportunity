import { DIFFICULTY_OPTIONS, GES_EMOTIONS, INSTRUMENTS, LIKERT_OPTIONS, type InstrumentId } from '@/core/questionnaires/instruments';
import { allItemKeys, type ItemVariant } from '@/core/questionnaires/variants';

/**
 * Keys shown to participants.
 *  - `content`: instrument content (items, instructions, response options, sociodemographic questions). A language is
 *    offered to participants only if ALL of them exist in that language (original text or reviewed override):
 *    items are never mixed with text of another language, because that would change the instrument.
 *  - `chrome`: navigation and generic labels (next, back, day…). If missing they fall back to English, as the
 *    original offered it/pl/ru/ar although several of these labels were not translated (see FEATURE_PARITY / i18n report).
 */
export function participantKeys(instruments: readonly InstrumentId[], variant: ItemVariant): { content: string[]; chrome: string[] } {
  const content = new Set<string>([
    'identification_info', 'identification', 'identification_form', 'birth_date', 'gender', 'male', 'female', 'non_binary',
    'birth_country', 'father_country', 'mother_country', 'mother_tongue', 'lang_satisfaction',
    ...DIFFICULTY_OPTIONS.map((o) => o.labelKey),
  ]);
  for (const id of instruments) {
    INSTRUMENTS[id].introKeys.forEach((k) => content.add(k));
    if (id === 'GES') {
      GES_EMOTIONS.forEach((e) => content.add(e.labelKey));
    } else {
      allItemKeys(id, variant).forEach((k) => content.add(k));
      LIKERT_OPTIONS.forEach((o) => content.add(o.labelKey));
    }
  }
  const chrome = ['questionnaire', 'language', 'day', 'month', 'year', 'min_length', 'required_field', 'personal_information',
    'done', 'next', 'back', 'submit', ...(instruments.includes('GES') ? ['ges_observations'] : [])];
  return { content: [...content], chrome };
}

export function missingKeys(dict: Record<string, unknown>, keys: readonly string[]): string[] {
  return keys.filter((k) => typeof dict[k] !== 'string' || (dict[k] as string).trim() === '');
}

/** Content keys for every possible variant of a link (age group is only known after identification). */
export function contentKeysForAllVariants(instruments: readonly InstrumentId[], context: ItemVariant['context']): string[] {
  const set = new Set<string>();
  for (const age of ['young', 'adult'] as const) participantKeys(instruments, { age, context }).content.forEach((k) => set.add(k));
  return [...set];
}
