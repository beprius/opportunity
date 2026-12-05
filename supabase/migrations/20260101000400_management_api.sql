-- =====================================================================================
-- Management API for researchers (role user) and supervisors.
-- All functions check authorization explicitly; writes run in a single transaction.
-- =====================================================================================

-- ---------- read models (security_invoker → RLS of the caller applies) ----------
create or replace view public.activity_overview with (security_invoker = true) as
select a.*,
       p.email  as owner_email,
       p.name   as owner_name,
       p.surname as owner_surname,
       (select count(*) from public.responses r where r.activity_id = a.id)::int     as response_count,
       (select count(*) from public.participants x where x.activity_id = a.id)::int  as participant_count,
       (select max(r.submitted_at) from public.responses r where r.activity_id = a.id) as last_response_at
  from public.activities a
  left join public.profiles p on p.id = a.owner_id;

create or replace view public.response_details with (security_invoker = true) as
select r.*, p.code, p.birth_date
  from public.responses r
  join public.participants p on p.id = r.participant_id;

grant select on public.activity_overview, public.response_details to authenticated;

-- ---------- responses ----------
-- Edition of a response (original PUT /responses/:id + edit modal). Changing code or birth date moves the
-- response to the corresponding participant (created if needed). Logged by the audit trigger.
create or replace function public.update_response(p_id uuid, p_payload jsonb) returns public.responses
language plpgsql volatile security definer set search_path = public as $$
declare
  r public.responses;
  v_part public.participants;
  v_code text;
  v_birth date;
  v_new_part uuid;
  v_out public.responses;
begin
  select * into r from public.responses where id = p_id for update;
  if not found or not public.can_access_activity(r.activity_id) then
    raise exception 'not_found' using errcode = 'P0404';
  end if;
  select * into v_part from public.participants where id = r.participant_id;
  v_code := lower(btrim(coalesce(p_payload ->> 'code', v_part.code)));
  v_birth := coalesce((p_payload ->> 'birth_date')::date, v_part.birth_date);
  if char_length(v_code) <> 4 then raise exception 'invalid_payload' using errcode = 'P0422', detail = 'code'; end if;
  if v_birth < date '1900-01-01' or v_birth > current_date then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'birth_date';
  end if;

  if v_code <> v_part.code or v_birth <> v_part.birth_date then
    insert into public.participants (activity_id, code, birth_date) values (r.activity_id, v_code, v_birth)
    on conflict (activity_id, code, birth_date) do nothing;
    select id into v_new_part from public.participants
     where activity_id = r.activity_id and code = v_code and birth_date = v_birth;
  else
    v_new_part := v_part.id;
  end if;

  update public.responses set
    participant_id       = v_new_part,
    lang                 = coalesce(p_payload ->> 'lang', lang),
    first_time           = coalesce((p_payload ->> 'first_time')::boolean, first_time),
    gender               = coalesce(p_payload ->> 'gender', gender),
    birth_country        = coalesce(btrim(p_payload ->> 'birth_country'), birth_country),
    father_birth_country = coalesce(btrim(p_payload ->> 'father_birth_country'), father_birth_country),
    mother_birth_country = coalesce(btrim(p_payload ->> 'mother_birth_country'), mother_birth_country),
    mother_tongue        = coalesce(btrim(p_payload ->> 'mother_tongue'), mother_tongue),
    difficulty           = coalesce((p_payload ->> 'difficulty')::smallint, difficulty),
    ges_observations     = case when p_payload ? 'ges_observations' then p_payload ->> 'ges_observations' else ges_observations end,
    -- an instrument can be corrected but not added/removed (would change the nature of the submission)
    ges    = case when p_payload ? 'ges' and ges is not null
                  then array(select jsonb_array_elements_text(p_payload -> 'ges'))::smallint[] else ges end,
    catch  = case when p_payload ? 'catch' and catch is not null
                  then array(select jsonb_array_elements_text(p_payload -> 'catch'))::smallint[] else catch end,
    natgen = case when p_payload ? 'natgen' and natgen is not null
                  then array(select jsonb_array_elements_text(p_payload -> 'natgen'))::smallint[] else natgen end,
    declared_phase   = case when p_payload ? 'declared_phase' then nullif(p_payload ->> 'declared_phase', '') else declared_phase end,
    declared_session = case when p_payload ? 'declared_session' then (nullif(p_payload ->> 'declared_session', ''))::int else declared_session end
  where id = p_id
  returning * into v_out;

  delete from public.participants p
   where p.id = v_part.id and not exists (select 1 from public.responses x where x.participant_id = p.id);
  return v_out;
end $$;

-- Original DELETE /responses/:id/all
create or replace function public.delete_activity_responses(p_activity uuid) returns integer
language plpgsql volatile security definer set search_path = public as $$
declare n integer;
begin
  if not public.can_access_activity(p_activity) then
    raise exception 'not_found' using errcode = 'P0404';
  end if;
  delete from public.responses where activity_id = p_activity;
  get diagnostics n = row_count;
  perform public.write_audit('bulk_delete', 'responses', null, p_activity, jsonb_build_object('count', n));
  return n;
end $$;

-- ---------- links ----------
create or replace function public.regenerate_link(p_activity uuid, p_kind text) returns public.questionnaire_links
language plpgsql volatile security definer set search_path = public as $$
declare l public.questionnaire_links;
begin
  if not public.can_access_activity(p_activity) then
    raise exception 'not_found' using errcode = 'P0404';
  end if;
  update public.questionnaire_links set is_active = false, revoked_at = now()
   where activity_id = p_activity and kind = p_kind and is_active;
  insert into public.questionnaire_links (activity_id, kind) values (p_activity, p_kind) returning * into l;
  return l;
end $$;

create or replace function public.set_link_active(p_link uuid, p_active boolean) returns public.questionnaire_links
language plpgsql volatile security definer set search_path = public as $$
declare l public.questionnaire_links;
begin
  select * into l from public.questionnaire_links where id = p_link;
  if not found or not public.can_access_activity(l.activity_id) then
    raise exception 'not_found' using errcode = 'P0404';
  end if;
  if p_active and exists (select 1 from public.questionnaire_links
                           where activity_id = l.activity_id and kind = l.kind and is_active and id <> l.id) then
    raise exception 'another link of this kind is active' using errcode = 'P0409';
  end if;
  update public.questionnaire_links set is_active = p_active, revoked_at = case when p_active then null else now() end
   where id = p_link returning * into l;
  return l;
end $$;

-- ---------- supervisor: users ----------
create or replace function public.admin_update_profile(
  p_user uuid, p_name text, p_surname text, p_organization text, p_role text, p_is_active boolean)
returns public.profiles
language plpgsql volatile security definer set search_path = public as $$
declare v public.profiles;
begin
  if not public.is_supervisor() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_role not in ('user', 'supervisor') then raise exception 'invalid role' using errcode = 'P0422'; end if;
  if (p_role <> 'supervisor' or not p_is_active)
     and exists (select 1 from public.profiles where id = p_user and role = 'supervisor' and is_active)
     and (select count(*) from public.profiles where role = 'supervisor' and is_active) <= 1 then
    raise exception 'At least one active supervisor must remain' using errcode = 'P0409';
  end if;
  update public.profiles set name = left(p_name, 120), surname = left(p_surname, 120),
         organization = left(p_organization, 200), role = p_role, is_active = p_is_active
   where id = p_user returning * into v;
  if not found then raise exception 'not_found' using errcode = 'P0404'; end if;
  return v;
end $$;

create or replace function public.admin_set_activity_owner(p_activity uuid, p_owner uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_supervisor() then raise exception 'forbidden' using errcode = '42501'; end if;
  if not exists (select 1 from public.profiles where id = p_owner) then
    raise exception 'not_found' using errcode = 'P0404';
  end if;
  update public.activities set owner_id = p_owner where id = p_activity;
end $$;

-- Before deleting a user, supervisors must reassign or delete the user's activities.
create or replace function public.admin_user_activity_count(p_user uuid) returns integer
language sql stable security definer set search_path = public as $$
  select case when public.is_supervisor() then (select count(*)::int from public.activities where owner_id = p_user) end;
$$;

-- ---------- supervisor: dashboard ----------
create or replace function public.dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_supervisor() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'users_pending_validation', (select count(*) from public.profiles where not validated),
    'activities', (select count(*) from public.activities),
    'participants', (select count(*) from public.participants),
    'responses', (select count(*) from public.responses),
    'by_country', coalesce((select jsonb_agg(x order by x.n desc) from (
        select initcap(btrim(country)) as country, count(*) as n from public.activities group by 1) x), '[]'::jsonb),
    'by_instrument', jsonb_build_object(
        'CATCH', (select count(*) from public.responses where catch is not null),
        'NATGEN', (select count(*) from public.responses where natgen is not null),
        'GES', (select count(*) from public.responses where ges is not null)),
    'recent_activities', coalesce((select jsonb_agg(x) from (
        select a.id, a.name, a.country, a.created_at, p.email as owner_email
          from public.activities a join public.profiles p on p.id = a.owner_id
         order by a.created_at desc limit 8) x), '[]'::jsonb)
  );
end $$;

-- ---------- supervisor: translations ----------
create or replace function public.is_scientific_translation_key(p_key text) returns boolean
language sql immutable as $$
  select p_key ~ '^(YOUNG_)?(CATCH|NATGEN)_[0-9]+(_games)?$'
      or p_key in ('GES_JOY', 'GES_REJECTION', 'GES_SADNESS', 'GES_ANGER', 'GES_FEAR',
                   'GES_instructions', 'GES_instructions2', 'catch_intro', 'catch_intro2', 'natgen_intro', 'natgen_intro2',
                   'strongly_disagree', 'disagree', 'cant_decide', 'agree', 'strongly_agree', 'ges_observations',
                   'lang_satisfaction', 'satisfaction_1', 'satisfaction_2', 'satisfaction_3', 'satisfaction_4', 'satisfaction_5',
                   'identification_info', 'gender', 'male', 'female', 'non_binary', 'birth_country', 'father_country',
                   'mother_country', 'mother_tongue');
$$;

-- p_value null → remove the override (back to the original text of the repository).
create or replace function public.set_translation(p_lang text, p_key text, p_value text, p_confirm_scientific boolean default false)
returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_old text;
  v_sci boolean := public.is_scientific_translation_key(p_key);
begin
  if not public.is_supervisor() then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_sci and not p_confirm_scientific then
    raise exception 'scientific_key_requires_confirmation' using errcode = 'P0428';
  end if;
  select value into v_old from public.translation_overrides where lang = p_lang and key = p_key;
  if p_value is null then
    delete from public.translation_overrides where lang = p_lang and key = p_key;
  else
    insert into public.translation_overrides (lang, key, value, updated_by) values (p_lang, p_key, p_value, auth.uid())
    on conflict (lang, key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
  end if;
  insert into public.translation_history (lang, key, old_value, new_value, is_scientific, changed_by)
  values (p_lang, p_key, v_old, p_value, v_sci, auth.uid());
  if v_sci then
    update public.app_settings set i18n_revision = i18n_revision + 1, updated_at = now() where id;
  end if;
  perform public.write_audit('translation', 'translation_overrides', p_lang || ':' || p_key, null,
    jsonb_build_object('old', v_old, 'new', p_value, 'scientific', v_sci));
end $$;

-- ---------- supervisor: settings & retention ----------
create or replace function public.update_app_settings(p_settings jsonb) returns public.app_settings
language plpgsql volatile security definer set search_path = public as $$
declare s public.app_settings;
begin
  if not public.is_supervisor() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.app_settings set
    require_supervisor_mfa      = coalesce((p_settings ->> 'require_supervisor_mfa')::boolean, require_supervisor_mfa),
    legacy_links_enabled        = coalesce((p_settings ->> 'legacy_links_enabled')::boolean, legacy_links_enabled),
    submissions_per_minute_link = coalesce((p_settings ->> 'submissions_per_minute_link')::int, submissions_per_minute_link),
    submissions_per_minute_ip   = coalesce((p_settings ->> 'submissions_per_minute_ip')::int, submissions_per_minute_ip),
    response_retention_months   = case when p_settings ? 'response_retention_months'
                                       then (p_settings ->> 'response_retention_months')::int else response_retention_months end,
    audit_retention_months      = case when p_settings ? 'audit_retention_months'
                                       then (p_settings ->> 'audit_retention_months')::int else audit_retention_months end,
    updated_at = now()
  where id returning * into s;
  perform public.write_audit('update', 'app_settings', 'settings', null, p_settings);
  return s;
end $$;

-- Data retention: deletes activities whose end date is older than the configured period (and their responses),
-- and old audit entries. p_dry_run = true only counts. Never runs automatically.
create or replace function public.purge_expired_data(p_dry_run boolean default true) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  s public.app_settings;
  v_acts integer := 0;
  v_resp integer := 0;
  v_audit integer := 0;
begin
  if not public.is_supervisor() then raise exception 'forbidden' using errcode = '42501'; end if;
  select * into s from public.app_settings where id;
  if s.response_retention_months is not null then
    select count(*), coalesce(sum((select count(*) from public.responses r where r.activity_id = a.id)), 0)
      into v_acts, v_resp
      from public.activities a where a.end_date < (current_date - make_interval(months => s.response_retention_months));
    if not p_dry_run then
      delete from public.activities a where a.end_date < (current_date - make_interval(months => s.response_retention_months));
    end if;
  end if;
  if s.audit_retention_months is not null then
    select count(*) into v_audit from public.audit_logs
     where occurred_at < now() - make_interval(months => s.audit_retention_months);
    if not p_dry_run then
      delete from public.audit_logs where occurred_at < now() - make_interval(months => s.audit_retention_months);
    end if;
  end if;
  if not p_dry_run then
    perform public.write_audit('purge', 'retention', null, null,
      jsonb_build_object('activities', v_acts, 'responses', v_resp, 'audit', v_audit));
  end if;
  return jsonb_build_object('dry_run', p_dry_run, 'activities', v_acts, 'responses', v_resp, 'audit_logs', v_audit);
end $$;

-- ---------- bootstrap (run ONCE from the Supabase SQL editor; not callable through the API) ----------
create or replace function public.bootstrap_supervisor(p_email text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid;
begin
  select id into v_id from public.profiles where email = lower(btrim(p_email));
  if v_id is null then
    raise exception 'No registered user with e-mail %. Register in the app and confirm the e-mail first.', p_email;
  end if;
  update public.profiles set role = 'supervisor', is_active = true where id = v_id;
  insert into public.audit_logs (actor_role, action, entity, entity_id, details)
  values ('sql-editor', 'bootstrap_supervisor', 'profiles', v_id::text, jsonb_build_object('email', lower(p_email)));
  return 'OK: ' || lower(p_email) || ' is now supervisor';
end $$;
revoke execute on function public.bootstrap_supervisor(text) from public, anon, authenticated;

grant execute on function
  public.update_response(uuid, jsonb), public.delete_activity_responses(uuid), public.regenerate_link(uuid, text),
  public.set_link_active(uuid, boolean), public.admin_update_profile(uuid, text, text, text, text, boolean),
  public.admin_set_activity_owner(uuid, uuid), public.admin_user_activity_count(uuid), public.dashboard_stats(),
  public.is_scientific_translation_key(text), public.set_translation(text, text, text, boolean),
  public.update_app_settings(jsonb), public.purge_expired_data(boolean)
to authenticated;

-- Hardening: views and any later table must not be reachable by anon unless granted explicitly.
revoke all on public.activity_overview, public.response_details from anon;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
