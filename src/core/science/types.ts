import type { ActivityContext, StudyObject, StudyType } from '../questionnaires/instruments';

/** Provider-independent representation of a submission ("response" in the original model). */
export interface ScienceResponse {
  id: string;
  /** Stable participant id (activity + code + birth date). */
  participantId: string;
  /** Participant code (original `identifier`), lower case. */
  code: string;
  /** Birth date, ISO calendar date YYYY-MM-DD. */
  birthDate: string;
  /** Submission timestamp, ISO 8601 (original `createdAt`). */
  submittedAt: string;
  lang: string;
  gender: string;
  birthCountry: string;
  fatherBirthCountry: string;
  motherBirthCountry: string;
  motherTongue: string;
  /** 0..4 */
  difficulty: number;
  firstTime: boolean;
  /** 5 values 1..7, or null/empty when GES was not answered in this submission. */
  ges: number[] | null;
  gesObservations: string | null;
  /** 19 values 0..4 or null. */
  catch: number[] | null;
  /** 15 values 0..4 or null. */
  natgen: number[] | null;
}

export interface ScienceActivity {
  id: string;
  name: string;
  studyObjects: StudyObject[];
  studyType: StudyType;
  context: ActivityContext;
  sessions: number;
}

/**
 * How submissions are grouped into participants.
 *  - 'participant': exact identity (code + full birth date). Proposed default (technical fix, see D-02).
 *  - 'legacy-details': original details/export key: code + Y + (M+1) + D, without zero padding (collisions possible).
 *  - 'legacy-results': original results key: code + Y + M(0-based) + weekday (getDay() bug).
 */
export type GroupingStrategy = 'participant' | 'legacy-details' | 'legacy-results';

export const has = (a: readonly number[] | null | undefined): a is number[] => Array.isArray(a) && a.length > 0;
