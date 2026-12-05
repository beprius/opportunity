import type { Activity, AppSettings, AuditEntry, Profile, QuestionnaireLink, ResponseRecord } from '@/domain/types';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const toProfile = (r: Row): Profile => ({
  id: r.id, email: r.email, name: r.name, surname: r.surname, organization: r.organization, role: r.role,
  validated: r.validated, isActive: r.is_active, createdAt: r.created_at,
});

export const toActivity = (r: Row): Activity => ({
  id: r.id, legacyId: r.legacy_id ?? null, ownerId: r.owner_id, name: r.name, school: r.school, country: r.country,
  region: r.region, location: r.location, studyObjects: r.study_objects, studyType: r.study_type, context: r.context,
  characteristics: r.characteristics ?? '', other: r.other ?? '', hasDisabledParticipants: r.has_disabled_participants,
  startDate: r.start_date, endDate: r.end_date, activityType: r.activity_type ?? null, sessions: r.sessions,
  plannedParticipants: r.planned_participants, createdAt: r.created_at, updatedAt: r.updated_at,
  responseCount: r.response_count ?? 0, participantCount: r.participant_count ?? 0, lastResponseAt: r.last_response_at ?? null,
  ownerEmail: r.owner_email ?? null, ownerName: r.owner_name ? `${r.owner_name} ${r.owner_surname ?? ''}`.trim() : null,
});

export const fromActivityInput = (a: Partial<Activity>): Row => {
  const out: Row = {};
  const map: [keyof Activity, string][] = [
    ['name', 'name'], ['school', 'school'], ['country', 'country'], ['region', 'region'], ['location', 'location'],
    ['studyObjects', 'study_objects'], ['studyType', 'study_type'], ['context', 'context'], ['characteristics', 'characteristics'],
    ['other', 'other'], ['hasDisabledParticipants', 'has_disabled_participants'], ['startDate', 'start_date'],
    ['endDate', 'end_date'], ['sessions', 'sessions'], ['plannedParticipants', 'planned_participants'],
  ];
  for (const [k, col] of map) if (a[k] !== undefined) out[col] = a[k];
  return out;
};

export const toLink = (r: Row): QuestionnaireLink => ({
  id: r.id, activityId: r.activity_id, kind: r.kind, token: r.token, isActive: r.is_active, createdAt: r.created_at, revokedAt: r.revoked_at,
});

export const toResponse = (r: Row): ResponseRecord => ({
  id: r.id, participantId: r.participant_id, code: r.code, birthDate: r.birth_date, submittedAt: r.submitted_at,
  lang: r.lang, gender: r.gender, birthCountry: r.birth_country, fatherBirthCountry: r.father_birth_country,
  motherBirthCountry: r.mother_birth_country, motherTongue: r.mother_tongue, difficulty: r.difficulty, firstTime: r.first_time,
  ges: r.ges, gesObservations: r.ges_observations, catch: r.catch, natgen: r.natgen,
  activityId: r.activity_id, linkId: r.link_id, itemVariant: r.item_variant, questionnaireVersion: r.questionnaire_version,
  declaredPhase: r.declared_phase, declaredSession: r.declared_session, source: r.source, updatedAt: r.updated_at,
});

export const toAudit = (r: Row): AuditEntry => ({
  id: r.id, occurredAt: r.occurred_at, actorId: r.actor_id, actorRole: r.actor_role, action: r.action, entity: r.entity,
  entityId: r.entity_id, activityId: r.activity_id, details: r.details ?? {},
});

export const toSettings = (r: Row): AppSettings => ({
  requireSupervisorMfa: r.require_supervisor_mfa, legacyLinksEnabled: r.legacy_links_enabled,
  submissionsPerMinuteLink: r.submissions_per_minute_link, submissionsPerMinuteIp: r.submissions_per_minute_ip,
  responseRetentionMonths: r.response_retention_months, auditRetentionMonths: r.audit_retention_months, i18nRevision: Number(r.i18n_revision),
});
