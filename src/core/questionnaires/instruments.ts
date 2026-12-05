/**
 * Scientific instruments of OPPORTUNITY.
 *
 * Source of truth: original Angular application (InefFront)
 *  - src/app/questionnaire/questionnaire/questionnaire.component.ts (items, scales, variants)
 *  - src/assets/i18n/*.json (item texts, kept verbatim in src/i18n/locales/original)
 *
 * Item texts are NOT stored here: they are translation keys whose texts come from the
 * original translation files. Do not rename keys, change the order or the coding.
 */

export type InstrumentId = 'CATCH' | 'NATGEN' | 'GES';

/** Values stored in `activities.study_objects` (original `Activity.studyObject`). */
export type StudyObject = 'social_inclusion' | 'gender_inequality' | 'GES';
export const STUDY_OBJECTS: readonly StudyObject[] = ['social_inclusion', 'gender_inequality', 'GES'];

export const STUDY_OBJECT_TO_INSTRUMENT: Record<StudyObject, InstrumentId> = {
  social_inclusion: 'CATCH',
  gender_inequality: 'NATGEN',
  GES: 'GES',
};

export type StudyType = 'traditional' | 'sport';
export const STUDY_TYPES: readonly StudyType[] = ['traditional', 'sport'];

export type ActivityContext = 'session_or_game' | 'didactic' | 'festival' | 'championship';
export const ACTIVITY_CONTEXTS: readonly ActivityContext[] = ['session_or_game', 'didactic', 'festival', 'championship'];

/** Gender values written by the original questionnaire (questionnaire.component.html). */
export const GENDERS = ['male', 'female', 'nonbinary'] as const;
export type Gender = (typeof GENDERS)[number];

/** Likert options of CATCH / NATGEN. Stored code 0..4, presented as 1..5. */
export const LIKERT_OPTIONS = [
  { code: 0, labelKey: 'strongly_disagree' },
  { code: 1, labelKey: 'disagree' },
  { code: 2, labelKey: 'cant_decide' },
  { code: 3, labelKey: 'agree' },
  { code: 4, labelKey: 'strongly_agree' },
] as const;

/** "How did you find the previous questions?" Stored code 0..4. */
export const DIFFICULTY_OPTIONS = [
  { code: 0, labelKey: 'satisfaction_1' },
  { code: 1, labelKey: 'satisfaction_2' },
  { code: 2, labelKey: 'satisfaction_3' },
  { code: 3, labelKey: 'satisfaction_4' },
  { code: 4, labelKey: 'satisfaction_5' },
] as const;

/** GES intensity scale: stored as 1..7 (no offset). */
export const GES_SCALE = [1, 2, 3, 4, 5, 6, 7] as const;

export interface GesEmotion {
  id: 'JOY' | 'REJECTION' | 'SADNESS' | 'ANGER' | 'FEAR';
  labelKey: string;
  /** Exact image order of the original component (image_1..image_4). */
  images: readonly [string, string, string, string];
}

/** Order = storage order of the GES array (index 0 = JOY ... index 4 = FEAR). */
export const GES_EMOTIONS: readonly GesEmotion[] = [
  { id: 'JOY', labelKey: 'GES_JOY', images: ['joy_neutral_w.png', 'joy_neutral_m.png', 'joy_w.png', 'joy_m.png'] },
  { id: 'REJECTION', labelKey: 'GES_REJECTION', images: ['disgust_neutral_m.png', 'disgust_neutral_w.png', 'disgust_m.png', 'disgust_w.png'] },
  { id: 'SADNESS', labelKey: 'GES_SADNESS', images: ['sadness_neutral_w.png', 'sadness_neutral_m.png', 'sadness_w.png', 'sadness_m.png'] },
  { id: 'ANGER', labelKey: 'GES_ANGER', images: ['anger_neutral_m.png', 'anger_neutral_w.png', 'anger_m.png', 'anger_w.png'] },
  { id: 'FEAR', labelKey: 'GES_FEAR', images: ['fear_neutral_w.png', 'fear_neutral_m.png', 'fear_w.png', 'fear_m.png'] },
];

export interface InstrumentDefinition {
  id: InstrumentId;
  version: string;
  itemCount: number;
  /** Minimum and maximum *stored* code. */
  minCode: number;
  maxCode: number;
  introKeys: readonly string[];
  titleKey: string;
  descriptionKey: string;
}

/**
 * Questionnaire versions. "1.0.0" = exactly the instrument as implemented in the original
 * application (OPPORTUNITY 1.x). Any change to items, order, coding or texts must create a new version.
 */
export const INSTRUMENTS: Record<InstrumentId, InstrumentDefinition> = {
  CATCH: {
    id: 'CATCH', version: '1.0.0', itemCount: 19, minCode: 0, maxCode: 4,
    introKeys: ['catch_intro', 'catch_intro2'], titleKey: 'CATCH_TITLE', descriptionKey: 'CATCH_description_html',
  },
  NATGEN: {
    id: 'NATGEN', version: '1.0.0', itemCount: 15, minCode: 0, maxCode: 4,
    introKeys: ['natgen_intro', 'natgen_intro2'], titleKey: 'NATGEN_TITLE', descriptionKey: 'NATGEN_description_html',
  },
  GES: {
    id: 'GES', version: '1.0.0', itemCount: 5, minCode: 1, maxCode: 7,
    introKeys: ['GES_instructions', 'GES_instructions2'], titleKey: 'GES_TITLE', descriptionKey: 'GES_description_html',
  },
};

export const QUESTIONNAIRE_BUNDLE_VERSION = 'OPP-1.0.0';
