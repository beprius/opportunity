import type { ActivityContext, StudyObject, StudyType } from '@/core/questionnaires/instruments';
import type { ScienceResponse } from '@/core/science';

export type Role = 'user' | 'supervisor';

export interface Profile {
  id: string;
  email: string;
  name: string;
  surname: string;
  organization: string;
  role: Role;
  validated: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface Activity {
  id: string;
  legacyId: string | null;
  ownerId: string;
  name: string;
  school: string;
  country: string;
  region: string;
  location: string;
  studyObjects: StudyObject[];
  studyType: StudyType;
  context: ActivityContext;
  characteristics: string;
  other: string;
  hasDisabledParticipants: boolean;
  startDate: string;
  endDate: string;
  activityType: number | null;
  sessions: number;
  plannedParticipants: number;
  createdAt: string;
  updatedAt: string;
  responseCount: number;
  participantCount: number;
  lastResponseAt: string | null;
  ownerEmail: string | null;
  ownerName: string | null;
}

export type ActivityInput = Pick<Activity,
  'name' | 'school' | 'country' | 'region' | 'location' | 'studyObjects' | 'studyType' | 'context' | 'characteristics' |
  'other' | 'hasDisabledParticipants' | 'startDate' | 'endDate' | 'sessions' | 'plannedParticipants'>;

export interface QuestionnaireLink {
  id: string;
  activityId: string;
  kind: 'main' | 'ges';
  token: string;
  isActive: boolean;
  createdAt: string;
  revokedAt: string | null;
}

export interface ResponseRecord extends ScienceResponse {
  activityId: string;
  linkId: string | null;
  itemVariant: string | null;
  questionnaireVersion: string;
  declaredPhase: 'PRE' | 'POST' | null;
  declaredSession: number | null;
  source: string;
  updatedAt: string;
}

export interface ResponseUpdate {
  code?: string;
  birth_date?: string;
  lang?: string;
  gender?: string;
  birth_country?: string;
  father_birth_country?: string;
  mother_birth_country?: string;
  mother_tongue?: string;
  difficulty?: number;
  ges_observations?: string;
  ges?: number[];
  catch?: number[];
  natgen?: number[];
  first_time?: boolean;
}

export interface AuditEntry {
  id: number;
  occurredAt: string;
  actorId: string | null;
  actorRole: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  activityId: string | null;
  details: Record<string, unknown>;
}

export interface AppSettings {
  requireSupervisorMfa: boolean;
  legacyLinksEnabled: boolean;
  submissionsPerMinuteLink: number;
  submissionsPerMinuteIp: number;
  responseRetentionMonths: number | null;
  auditRetentionMonths: number | null;
  i18nRevision: number;
}

export interface PublicQuestionnaire {
  kind: 'main' | 'ges';
  studyType: StudyType;
  instruments: ('CATCH' | 'NATGEN' | 'GES')[];
  questionnaireVersion: string;
  i18nRevision: number;
}

export interface SubmissionPayload {
  client_submission_id: string;
  code: string;
  birth_date: string;
  lang: string;
  difficulty: number;
  gender?: string;
  birth_country?: string;
  father_birth_country?: string;
  mother_birth_country?: string;
  mother_tongue?: string;
  catch?: number[];
  natgen?: number[];
  ges?: number[];
  ges_observations?: string;
}

export interface DashboardStats {
  users: number;
  users_pending_validation: number;
  activities: number;
  participants: number;
  responses: number;
  by_country: { country: string; n: number }[];
  by_instrument: { CATCH: number; NATGEN: number; GES: number };
  recent_activities: { id: string; name: string; country: string; created_at: string; owner_email: string }[];
}
