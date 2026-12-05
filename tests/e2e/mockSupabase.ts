import type { Page, Route } from '@playwright/test';

/** Synthetic data only. */
export const TOKEN = 'a'.repeat(32);
export const GES_TOKEN = 'b'.repeat(32);
export const LEGACY_ID = '5f8d0d55b54764421b7156c9';

export interface MockState {
  submissions: Record<string, unknown>[];
  known: boolean;
  instruments: string[];
  failFirstSubmit?: boolean;
}

const json = (route: Route, body: unknown, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });

export async function mockSupabase(page: Page, state: MockState) {
  await page.route('https://mock-project.supabase.test/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
    const path = url.pathname;
    if (path.endsWith('/rest/v1/translation_overrides')) return json(route, []);
    if (path.endsWith('/rpc/get_public_questionnaire')) {
      const body = req.postDataJSON() as { p_token: string };
      if (body.p_token === TOKEN) return json(route, { kind: 'main', study_type: 'traditional', instruments: state.instruments, questionnaire_version: 'OPP-1.0.0', i18n_revision: 1 });
      if (body.p_token === GES_TOKEN) return json(route, { kind: 'ges', study_type: 'sport', instruments: ['GES'], questionnaire_version: 'OPP-1.0.0', i18n_revision: 1 });
      return json(route, { code: 'P0400', message: 'invalid_link' }, 400);
    }
    if (path.endsWith('/rpc/resolve_legacy_link')) {
      const body = req.postDataJSON() as { p_legacy_activity_id: string; p_second: boolean };
      return json(route, { token: body.p_legacy_activity_id === LEGACY_ID ? (body.p_second ? GES_TOKEN : TOKEN) : null });
    }
    if (path.endsWith('/rpc/check_participant')) return json(route, { known: state.known });
    if (path.endsWith('/rpc/submit_response')) {
      if (state.failFirstSubmit) {
        state.failFirstSubmit = false;
        return route.abort('connectionreset');
      }
      const body = req.postDataJSON() as { p_payload: Record<string, unknown> };
      const dup = state.submissions.some((s) => s.client_submission_id === body.p_payload.client_submission_id);
      if (!dup) state.submissions.push(body.p_payload);
      return json(route, { id: '00000000-0000-4000-8000-000000000001', duplicate: dup });
    }
    if (path.includes('/auth/v1/token')) return json(route, { error: 'invalid_grant', error_description: 'Invalid login credentials', code: 'invalid_credentials' }, 400);
    return json(route, { message: `unmocked ${path}` }, 404);
  });
}
