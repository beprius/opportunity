import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hasSecondGesLink, instrumentsForLink } from '../../src/core/questionnaires/variants';
import type { ActivityContext, StudyObject } from '../../src/core/questionnaires/instruments';
import { ACT, admin, anon, asActor, linkToken, researcher } from './helpers';

const L = (n: number, v: number) => Array(n).fill(v);
const base = (over: Record<string, unknown> = {}) => ({
  client_submission_id: randomUUID(), code: 'ZzYy', birth_date: '2012-04-05', lang: 'es', difficulty: 2,
  gender: 'female', birth_country: 'Spain', father_birth_country: 'Spain', mother_birth_country: 'Peru', mother_tongue: 'Spanish',
  ...over,
});

describe('SQL link logic equals the TypeScript scientific module', () => {
  const objectSets: StudyObject[][] = [['GES'], ['social_inclusion'], ['gender_inequality'], ['social_inclusion', 'GES'],
    ['gender_inequality', 'GES'], ['social_inclusion', 'gender_inequality'], ['social_inclusion', 'gender_inequality', 'GES']];
  const contexts: ActivityContext[] = ['session_or_game', 'didactic', 'festival', 'championship'];
  it('for every combination', async () => {
    await admin(async (c) => {
      for (const o of objectSets) for (const ctx of contexts) {
        const r = await c.query(`select has_second_ges_link($1,$2) s, instruments_for_link($1,$2,'main') m, instruments_for_link($1,$2,'ges') g`, [o, ctx]);
        expect(r.rows[0].s).toBe(hasSecondGesLink({ studyObjects: o, context: ctx }));
        expect(r.rows[0].m).toEqual(instrumentsForLink({ studyObjects: o, context: ctx }, 'main'));
        expect(r.rows[0].g).toEqual(instrumentsForLink({ studyObjects: o, context: ctx }, 'ges'));
      }
    });
  });
});

describe('public questionnaire API', () => {
  it('rejects unknown or malformed tokens and exposes only the necessary data', async () => {
    await expect(asActor(anon, (c) => c.query(`select get_public_questionnaire('nope')`))).rejects.toThrow(/invalid_link/);
    await expect(asActor(anon, (c) => c.query(`select get_public_questionnaire($1)`, ['0'.repeat(32)]))).rejects.toThrow(/invalid_link/);
    const token = await linkToken(ACT.games);
    const q = (await asActor(anon, (c) => c.query(`select get_public_questionnaire($1) q`, [token]))).rows[0].q;
    expect(q).toEqual({ kind: 'main', study_type: 'traditional', instruments: ['CATCH', 'NATGEN'], questionnaire_version: 'OPP-1.0.0', i18n_revision: 0 });
    const g = (await asActor(anon, async (c) => c.query(`select get_public_questionnaire($1) q`, [await linkToken(ACT.games, 'ges')]))).rows[0].q;
    expect(g.instruments).toEqual(['GES']);
  });

  it('validates and stores a submission; duplicates are idempotent; returning participants reuse personal data', async () => {
    const token = await linkToken(ACT.games);
    await asActor(anon, async (c) => {
      const call = (p: object) => c.query(`select submit_response($1, $2::jsonb) r`, [token, JSON.stringify(p)]);
      const sp = async (fn: () => Promise<unknown>, re: RegExp) => {
        await c.query('savepoint s');
        await expect(fn()).rejects.toThrow(re);
        await c.query('rollback to savepoint s');
      };
      await sp(() => call(base({ catch: L(19, 2) })), /invalid_payload/); // NATGEN missing
      await sp(() => call(base({ catch: L(18, 2), natgen: L(15, 1) })), /invalid_payload/); // wrong length
      await sp(() => call(base({ catch: L(19, 5), natgen: L(15, 1) })), /invalid_payload/); // out of range
      await sp(() => call(base({ code: 'abc', catch: L(19, 2), natgen: L(15, 1) })), /invalid_payload/);
      await sp(() => call(base({ birth_date: '2999-01-01', catch: L(19, 2), natgen: L(15, 1) })), /invalid_payload/);
      await sp(() => call(base({ gender: 'x', catch: L(19, 2), natgen: L(15, 1) })), /invalid_payload/);

      const first = base({ catch: L(19, 2), natgen: L(15, 1), ges: L(5, 7) }); // GES is not part of this link → ignored
      const r1 = (await call(first)).rows[0].r;
      expect(r1.duplicate).toBe(false);
      const again = (await call(first)).rows[0].r;
      expect(again).toEqual({ id: r1.id, duplicate: true });

      const known = (await c.query(`select check_participant($1,'ZZYY','2012-04-05') k`, [token])).rows[0].k;
      expect(known).toEqual({ known: true });
      const r2 = (await call(base({ code: 'zzyy', gender: 'male', birth_country: 'X', catch: L(19, 4), natgen: L(15, 4) }))).rows[0].r;
      await c.query('reset role');
      const rows = (await c.query(`select id, first_time, gender, birth_country, ges, item_variant, participant_id from responses where id = any($1) order by submitted_at, first_time desc`, [[r1.id, r2.id]])).rows;
      expect(rows[0]).toMatchObject({ first_time: true, gender: 'female', ges: null, item_variant: 'young-games' });
      expect(rows[1]).toMatchObject({ first_time: false, gender: 'female', birth_country: 'Spain' });
      expect(rows[0].participant_id).toBe(rows[1].participant_id);
    });
  });

  it('anonymous users cannot read what they submitted', async () => {
    const token = await linkToken(ACT.festival);
    await asActor(anon, async (c) => {
      await c.query(`select submit_response($1, $2::jsonb)`, [token, JSON.stringify(base({ catch: L(19, 1), ges: L(5, 3) }))]);
      await expect(c.query('select * from responses')).rejects.toThrow(/permission denied/);
    });
  });

  it('rate-limits public endpoints per IP', async () => {
    const token = await linkToken(ACT.festival);
    await expect(asActor(anon, async (c) => {
      for (let i = 0; i < 4; i++) await c.query(`select check_participant($1,'abcd','2010-01-01')`, [token]);
    }, async (c) => { await c.query('update app_settings set submissions_per_minute_ip = 3'); })).rejects.toThrow(/rate_limited/);
  });

  it('revoked links stop working', async () => {
    const token = await linkToken(ACT.festival);
    await expect(asActor(anon, (c) => c.query(`select get_public_questionnaire($1)`, [token]), async (c) => {
      await c.query(`update questionnaire_links set is_active = false where token = $1`, [token]);
    })).rejects.toThrow(/invalid_link/);
  });

  it('resolves links of QR codes printed by OPPORTUNITY 1.x', async () => {
    const legacy = '634a5221ca0cfd001fa8fe6c';
    const res = await asActor(anon, (c) => c.query(`select resolve_legacy_link($1, true) a, resolve_legacy_link($1, false) b, resolve_legacy_link('zz', false) c`, [legacy]), async (c) => {
      await c.query(`update activities set legacy_id = $1 where id = $2`, [legacy, ACT.games]);
    });
    expect(res.rows[0].a.token).toBe(await linkToken(ACT.games, 'ges'));
    expect(res.rows[0].b.token).toBe(await linkToken(ACT.games, 'main'));
    expect(res.rows[0].c.token).toBeNull();
  });
});

describe('response management', () => {
  it('editing code / birth date moves the response to another participant and is audited', async () => {
    const id = await admin(async (c) => (await c.query(`select id from responses where activity_id=$1 order by submitted_at limit 1`, [ACT.festival])).rows[0].id);
    await asActor(researcher, async (c) => {
      const out = (await c.query(`select (update_response($1, '{"code":"QQQQ","birth_date":"2011-01-01","ges":[1,2,3,4,5]}'::jsonb)).*`, [id])).rows[0];
      const p = (await c.query(`select code, birth_date::text from participants where id = $1`, [out.participant_id])).rows[0];
      expect(p).toEqual({ code: 'qqqq', birth_date: '2011-01-01' });
      expect(out.ges).toEqual([1, 2, 3, 4, 5]);
      await c.query('reset role');
      const log = (await c.query(`select details from audit_logs where entity='responses' and entity_id=$1`, [id])).rows[0].details;
      expect(log.ges.new).toEqual([1, 2, 3, 4, 5]);
    });
  });
  it('rejects out-of-range corrections', async () => {
    const id = await admin(async (c) => (await c.query(`select id from responses where activity_id=$1 and catch is not null limit 1`, [ACT.festival])).rows[0].id);
    await expect(asActor(researcher, (c) => c.query(`select update_response($1, '{"catch":[9]}'::jsonb)`, [id]))).rejects.toThrow(/check constraint/);
  });
  it('bulk deletion removes responses and orphan participants', async () => {
    await asActor(researcher, async (c) => {
      const n = (await c.query(`select delete_activity_responses($1) n`, [ACT.festival])).rows[0].n;
      expect(n).toBeGreaterThan(0);
      expect((await c.query(`select count(*)::int n from participants where activity_id=$1`, [ACT.festival])).rows[0].n).toBe(0);
    });
  });
});
