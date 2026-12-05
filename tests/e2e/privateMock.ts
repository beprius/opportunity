import type { Page, Route } from '@playwright/test';

/** Synthetic researcher session and data (no real person, no real project). */
export const USER_ID = '11111111-1111-4111-8111-111111111111';
export const ACT_ID = 'aaaaaaaa-0000-4000-8000-000000000001';

const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
export function fakeSession(aal: 'aal1' | 'aal2' = 'aal1') {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const user = { id: USER_ID, aud: 'authenticated', role: 'authenticated', email: 'researcher@example.org', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
  return {
    access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USER_ID, aal, exp, role: 'authenticated' })}.signature`,
    refresh_token: 'refresh-token', token_type: 'bearer', expires_in: 3600, expires_at: exp, user,
  };
}

const activity = {
  id: ACT_ID, legacy_id: null, owner_id: USER_ID, name: 'Synthetic traditional games unit', school: 'Demo School', country: 'Andorra',
  region: 'Demo', location: 'Demo town', study_objects: ['social_inclusion', 'gender_inequality', 'GES'], study_type: 'traditional',
  context: 'didactic', characteristics: '', other: '', has_disabled_participants: false, start_date: '2026-01-10', end_date: '2030-06-30',
  activity_type: null, sessions: 2, planned_participants: 20, created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
  owner_email: 'researcher@example.org', owner_name: 'Demo', owner_surname: 'Researcher', response_count: 6, participant_count: 3, last_response_at: '2026-03-01T10:00:00Z',
};

function response(i: number, part: number, date: string, kind: 'main' | 'ges', v: number) {
  return {
    id: `00000000-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`, activity_id: ACT_ID, participant_id: `p${part}`, code: ['abcd', 'efgh', 'ijkl'][part],
    birth_date: '2012-05-0' + (part + 1), submitted_at: date, lang: 'en', gender: 'female', birth_country: 'x', father_birth_country: 'x', mother_birth_country: 'x',
    mother_tongue: 'x', difficulty: 1, first_time: i < 3, ges: kind === 'ges' ? [v + 1, 2, 2, 2, 2] : null, ges_observations: null,
    catch: kind === 'main' ? Array(19).fill(v) : null, natgen: kind === 'main' ? Array(15).fill(v) : null, link_id: null, item_variant: 'young-games',
    questionnaire_version: 'OPP-1.0.0', declared_phase: null, declared_session: null, source: 'questionnaire', updated_at: date,
  };
}
const responses = [
  response(1, 0, '2026-01-12T10:00:00Z', 'main', 1), response(2, 1, '2026-01-12T10:05:00Z', 'main', 2), response(3, 2, '2026-01-12T10:06:00Z', 'main', 2),
  response(4, 0, '2026-03-01T10:00:00Z', 'main', 3), response(5, 1, '2026-03-01T10:05:00Z', 'main', 3), response(6, 0, '2026-01-13T10:00:00Z', 'ges', 4),
];

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });

export async function loginAsResearcher(page: Page) {
  await page.addInitScript((s) => localStorage.setItem('opportunity-auth', JSON.stringify(s)), fakeSession());
  await page.route('https://mock-project.supabase.test/**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const url = new URL(req.url());
    const single = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object');
    const one = <T>(rows: T[]) => (single ? rows[0] ?? null : rows);
    const p = url.pathname;
    if (p.endsWith('/rest/v1/translation_overrides')) return json(route, []);
    if (p.endsWith('/rest/v1/profiles')) return json(route, one([{ id: USER_ID, email: 'researcher@example.org', name: 'Demo', surname: 'Researcher', organization: 'Demo University', role: 'user', validated: true, is_active: true, created_at: '2026-01-01T00:00:00Z' }]));
    if (p.endsWith('/rest/v1/activity_overview')) return json(route, one([activity]));
    if (p.endsWith('/rest/v1/response_details')) return json(route, responses);
    if (p.endsWith('/rest/v1/questionnaire_links')) return json(route, [
      { id: 'l1', activity_id: ACT_ID, kind: 'main', token: 'a'.repeat(32), is_active: true, created_at: '2026-01-01T00:00:00Z', revoked_at: null },
      { id: 'l2', activity_id: ACT_ID, kind: 'ges', token: 'b'.repeat(32), is_active: true, created_at: '2026-01-01T00:00:00Z', revoked_at: null },
    ]);
    if (p.endsWith('/rest/v1/app_settings')) return json(route, one([{ require_supervisor_mfa: true, legacy_links_enabled: true, submissions_per_minute_link: 120, submissions_per_minute_ip: 30, response_retention_months: null, audit_retention_months: null, i18n_revision: 1 }]));
    if (p.includes('/auth/v1/user')) return json(route, fakeSession().user);
    if (p.includes('/auth/v1/logout')) return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } });
    return json(route, { message: `unmocked ${p}` }, 404);
  });
}
