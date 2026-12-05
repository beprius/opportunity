import pg from 'pg';

export const DB_URL = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/opportunity_test';

export const USERS = {
  researcher: '11111111-1111-4111-8111-111111111111',
  supervisor: '22222222-2222-4222-8222-222222222222',
  pending: '33333333-3333-4333-8333-333333333333',
} as const;

export const ACT = {
  games: 'aaaaaaaa-0000-4000-8000-000000000001',
  festival: 'aaaaaaaa-0000-4000-8000-000000000002',
  league: 'aaaaaaaa-0000-4000-8000-000000000003',
} as const;

export type Actor = { role: 'anon' } | { role: 'authenticated'; sub: string; aal?: 'aal1' | 'aal2' };

/**
 * Runs `fn` inside a transaction that is always rolled back, impersonating the actor exactly like
 * PostgREST does on Supabase (SET ROLE + request.jwt.claims).
 */
export async function asActor<T>(actor: Actor, fn: (c: pg.Client) => Promise<T>, setup?: (c: pg.Client) => Promise<void>): Promise<T> {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query('begin');
    if (setup) await setup(c);
    const claims = actor.role === 'anon' ? { role: 'anon' } : { sub: actor.sub, role: 'authenticated', aal: actor.aal ?? 'aal1' };
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)]);
    await c.query(`select set_config('request.headers', $1, true)`, [JSON.stringify({ 'x-forwarded-for': '203.0.113.7' })]);
    await c.query(`set local role ${actor.role}`);
    return await fn(c);
  } finally {
    await c.query('rollback').catch(() => undefined);
    await c.end();
  }
}

export const anon: Actor = { role: 'anon' };
export const researcher: Actor = { role: 'authenticated', sub: USERS.researcher };
export const supervisorAal1: Actor = { role: 'authenticated', sub: USERS.supervisor, aal: 'aal1' };
export const supervisorAal2: Actor = { role: 'authenticated', sub: USERS.supervisor, aal: 'aal2' };

export async function admin<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

/** Enables the production default (supervisor MFA required) inside the test transaction. */
export const requireMfa = async (c: pg.Client) => {
  await c.query('update public.app_settings set require_supervisor_mfa = true');
};

export async function linkToken(activity: string, kind: 'main' | 'ges' = 'main'): Promise<string> {
  return admin(async (c) => (await c.query(`select token from questionnaire_links where activity_id=$1 and kind=$2 and is_active`, [activity, kind])).rows[0].token);
}
