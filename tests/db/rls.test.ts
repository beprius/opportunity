import { describe, expect, it } from 'vitest';
import { ACT, USERS, admin, anon, asActor, requireMfa, researcher, supervisorAal1, supervisorAal2 } from './helpers';

const denied = /permission denied|row-level security|forbidden|not_found|violates/i;

describe('anonymous access', () => {
  it.each(['profiles', 'activities', 'participants', 'responses', 'questionnaire_links', 'audit_logs', 'app_settings',
    'translation_history', 'rate_limits', 'activity_overview', 'response_details'])('cannot read %s', async (table) => {
    await expect(asActor(anon, (c) => c.query(`select * from public.${table}`))).rejects.toThrow(/permission denied/);
  });
  it('can read questionnaire versions and translation overrides', async () => {
    const r = await asActor(anon, (c) => c.query('select id from questionnaire_versions order by id'));
    expect(r.rows.map((x) => x.id)).toEqual(['CATCH@1.0.0', 'GES@1.0.0', 'NATGEN@1.0.0']);
    await asActor(anon, (c) => c.query('select * from translation_overrides'));
  });
  it('cannot insert a response directly (only through submit_response)', async () => {
    await expect(asActor(anon, (c) => c.query(`insert into responses (activity_id) values ($1)`, [ACT.games]))).rejects.toThrow(denied);
  });
  it('cannot call management functions or bootstrap', async () => {
    await expect(asActor(anon, (c) => c.query(`select dashboard_stats()`))).rejects.toThrow(/permission denied/);
    await expect(asActor(anon, (c) => c.query(`select bootstrap_supervisor('x@example.org')`))).rejects.toThrow(/permission denied/);
  });
});

describe('researcher (role user) isolation', () => {
  it('sees only own activities, responses and participants', async () => {
    await asActor(researcher, async (c) => {
      const acts = await c.query('select id from activities order by id');
      expect(acts.rows.map((r) => r.id)).toEqual([ACT.games, ACT.festival]);
      expect((await c.query('select * from responses where activity_id = $1', [ACT.league])).rowCount).toBe(0);
      expect((await c.query('select * from participants where activity_id = $1', [ACT.league])).rowCount).toBe(0);
      expect((await c.query('select * from activity_overview where id = $1', [ACT.league])).rowCount).toBe(0);
      expect((await c.query('select * from profiles')).rows.map((r) => r.id)).toEqual([USERS.researcher]);
    });
  });
  it('cannot modify or delete another user\'s activity or responses', async () => {
    await asActor(researcher, async (c) => {
      expect((await c.query(`update activities set name = 'hacked' where id = $1`, [ACT.league])).rowCount).toBe(0);
      expect((await c.query(`delete from activities where id = $1`, [ACT.league])).rowCount).toBe(0);
      expect((await c.query(`delete from responses where activity_id = $1`, [ACT.league])).rowCount).toBe(0);
    });
    await expect(asActor(researcher, (c) => c.query(`select delete_activity_responses($1)`, [ACT.league]))).rejects.toThrow(/not_found/);
    const other = await admin(async (c) => (await c.query(`select id from responses where activity_id=$1 limit 1`, [ACT.league])).rows[0].id);
    await expect(asActor(researcher, (c) => c.query(`select update_response($1, '{"difficulty": 0}')`, [other]))).rejects.toThrow(/not_found/);
  });
  it('gender is normalised to "nonbinary" (decision Q-06)', async () => {
    const own = await admin(async (c) => (await c.query(`select id from responses where activity_id=$1 limit 1`, [ACT.games])).rows[0].id);
    await expect(asActor(researcher, (c) => c.query(`select update_response($1, '{"gender": "non_binary"}')`, [own]))).rejects.toThrow(/responses_gender_check|invalid/);
    const r = await asActor(researcher, async (c) => {
      await c.query(`select update_response($1, '{"gender": "nonbinary"}')`, [own]);
      return (await c.query(`select gender from responses where id = $1`, [own])).rows[0].gender;
    });
    expect(r).toBe('nonbinary');
    const legacy = await admin(async (c) => (await c.query(`select count(*)::int n from responses where gender = 'non_binary'`)).rows[0].n);
    expect(legacy).toBe(0);
  });
  it('cannot escalate privileges through the profile', async () => {
    await expect(asActor(researcher, (c) => c.query(`update profiles set role = 'supervisor' where id = $1`, [USERS.researcher]))).rejects.toThrow(/permission denied/);
    await expect(asActor(researcher, (c) => c.query(`update profiles set is_active = true where id = $1`, [USERS.researcher]))).rejects.toThrow(/permission denied/);
    await expect(asActor(researcher, (c) => c.query(`select admin_update_profile($1, 'a','b','c','supervisor', true)`, [USERS.researcher]))).rejects.toThrow(/forbidden/);
    const r = await asActor(researcher, (c) => c.query(`update profiles set name = 'Rita2' where id = $1 returning name`, [USERS.researcher]));
    expect(r.rows[0].name).toBe('Rita2');
  });
  it('cannot assign an activity to another user', async () => {
    await expect(asActor(researcher, (c) => c.query(`update activities set owner_id = $1 where id = $2`, [USERS.supervisor, ACT.games]))).rejects.toThrow(/supervisor/);
    const ins = await asActor(researcher, (c) =>
      c.query(`insert into activities (owner_id, name, school, country, region, location, study_objects, study_type, context,
        has_disabled_participants, start_date, end_date, planned_participants)
        values ($1,'x','x','x','x','x','{GES}','sport','festival',false,'2026-01-01','2026-01-01',3) returning owner_id`, [USERS.supervisor]));
    expect(ins.rows[0].owner_id).toBe(USERS.researcher);
  });
  it('cannot change the scientific configuration once responses exist, but can edit descriptive fields', async () => {
    await expect(asActor(researcher, (c) => c.query(`update activities set sessions = 5 where id = $1`, [ACT.games]))).rejects.toThrow(/scientific configuration/);
    const ok = await asActor(researcher, (c) => c.query(`update activities set school = 'Other school' where id = $1`, [ACT.games]));
    expect(ok.rowCount).toBe(1);
  });
  it('sign-up metadata cannot create supervisors', async () => {
    const role = await admin(async (c) => {
      await c.query('begin');
      const r = await c.query(`insert into auth.users (email, raw_user_meta_data) values ('evil@example.org', '{"role":"supervisor","name":"E"}') returning id`);
      const p = await c.query(`select role, validated from profiles where id = $1`, [r.rows[0].id]);
      await c.query('rollback');
      return p.rows[0];
    });
    expect(role).toEqual({ role: 'user', validated: false });
  });
});

describe('supervisor', () => {
  it('without MFA (aal1) behaves as an ordinary user when MFA is required', async () => {
    const rows = await asActor(supervisorAal1, async (c) => (await c.query('select id from activities')).rows, requireMfa);
    expect(rows.map((r) => r.id)).toEqual([ACT.league]);
    await expect(asActor(supervisorAal1, (c) => c.query('select dashboard_stats()'), requireMfa)).rejects.toThrow(/forbidden/);
  });
  it('with MFA (aal2) sees and manages everything', async () => {
    await asActor(supervisorAal2, async (c) => {
      expect((await c.query('select id from activities')).rowCount).toBe(3);
      expect((await c.query('select id from profiles')).rowCount).toBe(3);
      const stats = (await c.query('select dashboard_stats() s')).rows[0].s;
      expect(stats.activities).toBe(3);
      await c.query(`select admin_set_activity_owner($1, $2)`, [ACT.league, USERS.researcher]);
      await c.query(`update activities set sessions = 4 where id = $1`, [ACT.games]);
      expect((await c.query('select count(*)::int n from audit_logs')).rows[0].n).toBeGreaterThan(0);
    }, requireMfa);
  });
  it('cannot remove the last active supervisor', async () => {
    await expect(asActor(supervisorAal2, (c) => c.query(`select admin_update_profile($1,'S','S','O','user',true)`, [USERS.supervisor]))).rejects.toThrow(/At least one/);
  });
  it('promotes a user and the change is audited', async () => {
    await asActor(supervisorAal2, async (c) => {
      await c.query(`select admin_update_profile($1,'Rita','Recerca','Demo University','supervisor',true)`, [USERS.researcher]);
      const log = await c.query(`select details from audit_logs where entity='profiles' and entity_id=$1 order by id desc limit 1`, [USERS.researcher]);
      expect(log.rows[0].details.role).toEqual({ old: 'user', new: 'supervisor' });
    });
  });
});

describe('translations', () => {
  it('only supervisors edit; scientific keys need explicit confirmation and bump the revision', async () => {
    await expect(asActor(researcher, (c) => c.query(`select set_translation('ca','home','Inici')`))).rejects.toThrow(/forbidden/);
    await asActor(supervisorAal2, async (c) => {
      await c.query(`select set_translation('ca','home','Inici')`);
      await expect(c.query(`savepoint s; select set_translation('en','CATCH_1','changed')`)).rejects.toThrow(/confirmation/);
      await c.query('rollback to savepoint s');
      const before = (await c.query('select i18n_revision from app_settings')).rows[0].i18n_revision;
      await c.query(`select set_translation('en','CATCH_1','changed', true)`);
      const after = (await c.query('select i18n_revision from app_settings')).rows[0].i18n_revision;
      expect(Number(after)).toBe(Number(before) + 1);
      expect((await c.query(`select count(*)::int n from translation_history`)).rows[0].n).toBe(2);
    });
  });
});

describe('links', () => {
  it('creates / revokes the GES link when the context changes and supports regeneration', async () => {
    await asActor(supervisorAal2, async (c) => {
      await c.query(`update activities set context = 'festival' where id = $1`, [ACT.games]);
      const active = await c.query(`select kind from questionnaire_links where activity_id=$1 and is_active order by kind`, [ACT.games]);
      expect(active.rows.map((r) => r.kind)).toEqual(['main']);
      const old = (await c.query(`select token from questionnaire_links where activity_id=$1 and kind='main' and is_active`, [ACT.games])).rows[0].token;
      const fresh = (await c.query(`select (regenerate_link($1,'main')).token`, [ACT.games])).rows[0].token;
      expect(fresh).not.toBe(old);
    });
  });
});

describe('API surface', () => {
  it('anon can execute only the public questionnaire functions and pure helpers', async () => {
    const r = await admin((c) => c.query(`
      select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute') order by 1`));
    expect(r.rows.map((x) => x.proname)).toEqual([
      'check_participant', 'get_public_questionnaire', 'has_second_ges_link', 'instruments_for_link',
      'is_scientific_translation_key', 'resolve_legacy_link', 'submit_response', 'valid_answer_array',
    ]);
  });
  it('every table in public has RLS enabled', async () => {
    const r = await admin((c) => c.query(`select relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relkind='r' and not c.relrowsecurity`));
    expect(r.rows).toEqual([]);
  });
});
