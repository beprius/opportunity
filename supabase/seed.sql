-- =====================================================================================
-- SYNTHETIC DATA FOR LOCAL DEVELOPMENT AND TESTS ONLY. No real person is represented.
-- Loaded automatically by `supabase db reset` (local stack). NEVER run in production.
-- Demo accounts (local only): researcher@example.org / supervisor@example.org — password: Opportunity-Demo-2026
-- =====================================================================================
select setseed(0.4242);

insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at) values
  ('11111111-1111-4111-8111-111111111111', 'researcher@example.org',
   '{"name":"Rita","surname":"Recerca","organization":"Demo University"}', now()),
  ('22222222-2222-4222-8222-222222222222', 'supervisor@example.org',
   '{"name":"Sergi","surname":"Supervisor","organization":"Demo Institute"}', now()),
  ('33333333-3333-4333-8333-333333333333', 'pending@example.org',
   '{"name":"Pau","surname":"Pendent","organization":"Demo School"}', null)
on conflict (id) do nothing;

-- Make the demo accounts usable for password login on a local Supabase stack (GoTrue columns).
do $$
begin
  if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users'
             and column_name = 'encrypted_password') then
    execute $q$
      update auth.users set
        instance_id = '00000000-0000-0000-0000-000000000000', aud = 'authenticated', role = 'authenticated',
        encrypted_password = extensions.crypt('Opportunity-Demo-2026', extensions.gen_salt('bf')),
        confirmation_token = '', recovery_token = '', email_change_token_new = '', email_change = '',
        raw_app_meta_data = '{"provider":"email","providers":["email"]}', updated_at = now()
      where email like '%@example.org'
    $q$;
    execute $q$
      insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      select gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
        from auth.users u where u.email like '%@example.org'
      on conflict do nothing
    $q$;
  end if;
end $$;

-- In the local stack MFA would block the demo supervisor; production keeps the default (true).
update public.app_settings set require_supervisor_mfa = false where id;
update public.profiles set role = 'supervisor' where id = '22222222-2222-4222-8222-222222222222';

insert into public.activities (id, owner_id, name, school, country, region, location, study_objects, study_type, context,
  characteristics, other, has_disabled_participants, start_date, end_date, sessions, planned_participants) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', 'Traditional games week (demo)',
   'Demo Primary School', 'Spain', 'Catalonia', 'Lleida', array['social_inclusion','gender_inequality','GES'], 'traditional',
   'didactic', 'Mixed group, 6th grade', 'Synthetic data', true, date '2026-03-02', date '2026-03-27', 3, 24),
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', 'Inclusive football festival (demo)',
   'Demo Sports Club', 'Portugal', 'Norte', 'Porto', array['social_inclusion','GES'], 'sport',
   'festival', '', '', false, date '2026-04-18', date '2026-04-18', 1, 40),
  ('aaaaaaaa-0000-4000-8000-000000000003', '22222222-2222-4222-8222-222222222222', 'Regional league (demo)',
   'Demo High School', 'Croatia', 'Zagreb', 'Zagreb', array['gender_inequality'], 'sport',
   'championship', 'Adults and teenagers', '', false, date '2026-01-10', date '2026-05-30', 1, 30)
on conflict (id) do nothing;

-- Synthetic participants and responses.
do $$
declare
  a record;
  p int;
  k int;
  v_part uuid;
  v_code text;
  v_birth date;
  v_n int;
  v_t timestamptz;
  v_known boolean;
  v_main uuid;
  v_ges uuid;
  instr text[];
  letters text := 'abcdefghijklmnoprstuv';
begin
  for a in select * from public.activities where id::text like 'aaaaaaaa-%' loop
    select id into v_main from public.questionnaire_links where activity_id = a.id and kind = 'main' and is_active;
    select id into v_ges from public.questionnaire_links where activity_id = a.id and kind = 'ges' and is_active;
    for p in 1 .. 18 loop
      v_code := substr(letters, 1 + floor(random() * 21)::int, 1) || substr(letters, 1 + floor(random() * 21)::int, 1)
             || substr(letters, 1 + floor(random() * 21)::int, 1) || substr(letters, 1 + floor(random() * 21)::int, 1);
      v_birth := date '2008-01-01' + (floor(random() * 2500))::int;
      insert into public.participants (activity_id, code, birth_date) values (a.id, v_code, v_birth)
      on conflict do nothing returning id into v_part;
      continue when v_part is null;
      v_n := case when random() < 0.15 then 1 else 2 * least(a.sessions, 1 + floor(random() * a.sessions)::int) end;
      v_t := a.start_date::timestamptz + interval '9 hours';
      v_known := false;
      for k in 1 .. v_n loop
        v_t := v_t + case when k % 2 = 1 then interval '1 day' else interval '90 minutes' end;
        -- odd submission → main link (CATCH/NATGEN, + GES when no second link); GES-only link in between
        instr := public.instruments_for_link(a.study_objects, a.context, case when v_ges is not null and k > 2 then 'ges' else 'main' end);
        insert into public.responses (activity_id, participant_id, link_id, submitted_at, lang, first_time, gender,
          birth_country, father_birth_country, mother_birth_country, mother_tongue, difficulty, ges, ges_observations,
          catch, natgen, item_variant, client_submission_id, source)
        values (a.id, v_part, case when v_ges is not null and k > 2 then v_ges else v_main end, v_t,
          (array['en','es','pt','hr','fr'])[1 + floor(random() * 5)::int], not v_known,
          (array['male','female','nonbinary'])[1 + floor(random() * 3)::int],
          a.country, a.country, (array['Morocco','Romania', a.country])[1 + floor(random() * 3)::int],
          (array['Catalan','Spanish','Portuguese','Croatian','Arabic'])[1 + floor(random() * 5)::int],
          floor(random() * 5)::smallint,
          case when 'GES' = any (instr) then array(select (1 + floor(random() * 7))::smallint from generate_series(1, 5)) end,
          case when 'GES' = any (instr) then 'Synthetic observation ' || k end,
          case when 'CATCH' = any (instr) then array(select floor(random() * 5)::smallint from generate_series(1, 19)) end,
          case when 'NATGEN' = any (instr) then array(select floor(random() * 5)::smallint from generate_series(1, 15)) end,
          public.item_variant_for(v_birth, a.study_type, v_t), gen_random_uuid(), 'manual');
        v_known := true;
      end loop;
    end loop;
  end loop;
end $$;
