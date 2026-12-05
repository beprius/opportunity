import { supabase } from '@/lib/supabase';
import type { PublicQuestionnaire, SubmissionPayload } from '@/domain/types';
import { unwrap } from './errors';

/** Anonymous questionnaire API (participants without account). */
export const publicQuestionnaireRepository = {
  async load(token: string): Promise<PublicQuestionnaire> {
    const d = unwrap(await supabase().rpc('get_public_questionnaire', { p_token: token })) as { kind: PublicQuestionnaire['kind']; study_type: PublicQuestionnaire['studyType']; instruments: PublicQuestionnaire['instruments']; questionnaire_version: string; i18n_revision: number };
    return { kind: d.kind, studyType: d.study_type, instruments: d.instruments, questionnaireVersion: d.questionnaire_version, i18nRevision: d.i18n_revision };
  },
  async isKnownParticipant(token: string, code: string, birthDate: string): Promise<boolean> {
    const d = unwrap(await supabase().rpc('check_participant', { p_token: token, p_code: code, p_birth_date: birthDate })) as { known: boolean };
    return d.known;
  },
  async submit(token: string, payload: SubmissionPayload): Promise<{ id: string; duplicate: boolean }> {
    return unwrap(await supabase().rpc('submit_response', { p_token: token, p_payload: payload })) as { id: string; duplicate: boolean };
  },
  async resolveLegacy(legacyId: string, second: boolean): Promise<string | null> {
    const d = unwrap(await supabase().rpc('resolve_legacy_link', { p_legacy_activity_id: legacyId, p_second: second })) as { token: string | null };
    return d.token;
  },
};
