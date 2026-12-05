-- =====================================================================================
-- Authorization helpers, triggers, Row Level Security and grants.
-- Principle of least privilege: Supabase grants ALL on new tables to anon/authenticated by default,
-- so everything is revoked first and only the minimum is granted back.
-- =====================================================================================

-- ---------- authorization helpers ----------
create or replace function public.current_aal() returns text
language sql stable as $$
  select coalesce(nullif(auth.jwt() ->> 'aal', ''), 'aal1');
$$;

-- Supervisor = role 'supervisor', active, and (if required) authenticated with MFA (aal2).
create or replace function public.is_supervisor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'supervisor' and p.is_active
  ) and (
    not (select s.require_supervisor_mfa from public.app_settings s where s.id)
    or public.current_aal() = 'aal2'
  );
$$;

create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_active);
$$;

create or replace function public.can_access_activity(p_activity uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_supervisor()
      or exists (select 1 from public.activities a
                 join public.profiles p on p.id = a.owner_id
                 where a.id = p_activity and a.owner_id = auth.uid() and p.is_active);
$$;

-- ---------- audit ----------
create or replace function public.write_audit(p_action text, p_entity text, p_entity_id text, p_activity uuid, p_details jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs (actor_id, actor_role, action, entity, entity_id, activity_id, details)
  values (auth.uid(),
          coalesce((select role from public.profiles where id = auth.uid()), current_user),
          p_action, p_entity, p_entity_id, p_activity, coalesce(p_details, '{}'::jsonb));
end $$;

-- Generic row audit: stores changed columns (old → new). Responses: scientific modifications are logged in full.
create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op in ('UPDATE', 'INSERT') then to_jsonb(new) end;
  v_diff jsonb := '{}'::jsonb;
  k text;
  v_activity uuid;
begin
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_new) loop
      if k <> 'updated_at' and (v_old -> k) is distinct from (v_new -> k) then
        v_diff := v_diff || jsonb_build_object(k, jsonb_build_object('old', v_old -> k, 'new', v_new -> k));
      end if;
    end loop;
    if v_diff = '{}'::jsonb then return new; end if;
  elsif tg_op = 'DELETE' then
    v_diff := jsonb_build_object('deleted', v_old);
  else
    v_diff := jsonb_build_object('created', v_new);
  end if;
  v_activity := case tg_table_name
                  when 'activities' then coalesce(v_new, v_old) ->> 'id'
                  when 'profiles' then null
                  else coalesce(v_new, v_old) ->> 'activity_id' end;
  perform public.write_audit(lower(tg_op), tg_table_name, coalesce(v_new, v_old) ->> 'id', v_activity, v_diff);
  return coalesce(new, old);
end $$;

create trigger audit_activities after insert or update or delete on public.activities
  for each row execute function public.audit_row();
create trigger audit_responses after update or delete on public.responses
  for each row execute function public.audit_row();
create trigger audit_profiles after update or delete on public.profiles
  for each row execute function public.audit_row();
create trigger audit_links after insert or update on public.questionnaire_links
  for each row execute function public.audit_row();

-- ---------- auth.users → profiles ----------
-- Role is ALWAYS 'user' on sign-up, whatever metadata the client sends (no privilege escalation).
create or replace function public.handle_new_auth_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, surname, organization, role, validated)
  values (
    new.id,
    lower(new.email),
    left(coalesce(new.raw_user_meta_data ->> 'name', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'surname', ''), 120),
    left(coalesce(new.raw_user_meta_data ->> 'organization', ''), 200),
    'user',
    new.email_confirmed_at is not null
  )
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function public.handle_auth_user_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.profiles
     set validated = new.email_confirmed_at is not null,
         email = lower(new.email)
   where id = new.id
     and (validated is distinct from (new.email_confirmed_at is not null) or email is distinct from lower(new.email));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_auth_user();
create trigger on_auth_user_updated after update of email, email_confirmed_at on auth.users
  for each row execute function public.handle_auth_user_update();

-- ---------- link logic (SQL port of src/core/questionnaires/variants.ts) ----------
create or replace function public.has_second_ges_link(p_objects text[], p_context text) returns boolean
language sql immutable as $$
  select ('social_inclusion' = any (p_objects) or 'gender_inequality' = any (p_objects))
     and 'GES' = any (p_objects)
     and p_context in ('championship', 'didactic');
$$;

create or replace function public.instruments_for_link(p_objects text[], p_context text, p_kind text) returns text[]
language sql immutable as $$
  select array_remove(array[
    case when 'social_inclusion' = any (p_objects) and p_kind = 'main' then 'CATCH' end,
    case when 'gender_inequality' = any (p_objects) and p_kind = 'main' then 'NATGEN' end,
    case when 'GES' = any (p_objects)
              and (not public.has_second_ges_link(p_objects, p_context) or p_kind = 'ges') then 'GES' end
  ], null);
$$;

-- Keeps the questionnaire links of an activity in sync with its configuration.
create or replace function public.sync_activity_links() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.questionnaire_links where activity_id = new.id and kind = 'main' and is_active) then
    insert into public.questionnaire_links (activity_id, kind) values (new.id, 'main');
  end if;
  if public.has_second_ges_link(new.study_objects, new.context) then
    if not exists (select 1 from public.questionnaire_links where activity_id = new.id and kind = 'ges' and is_active) then
      insert into public.questionnaire_links (activity_id, kind) values (new.id, 'ges');
    end if;
  else
    update public.questionnaire_links set is_active = false, revoked_at = now()
     where activity_id = new.id and kind = 'ges' and is_active;
  end if;
  return new;
end $$;

create trigger activities_sync_links after insert or update of study_objects, context on public.activities
  for each row execute function public.sync_activity_links();

-- ---------- activity guards ----------
create or replace function public.guard_activity_update() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.owner_id is distinct from old.owner_id and not public.is_supervisor() then
    raise exception 'Only a supervisor can change the responsible user' using errcode = '42501';
  end if;
  -- legacy_id / created_at can only be set by privileged contexts without JWT (SQL editor, migration scripts)
  if auth.uid() is not null then
    new.legacy_id := old.legacy_id;
    new.created_at := old.created_at;
  end if;
  -- Scientific configuration is frozen once responses exist (except for supervisors).
  if (new.study_objects is distinct from old.study_objects or new.study_type is distinct from old.study_type
      or new.context is distinct from old.context or new.sessions is distinct from old.sessions)
     and exists (select 1 from public.responses r where r.activity_id = old.id)
     and not public.is_supervisor() then
    raise exception 'The scientific configuration of an activity with responses can only be changed by a supervisor'
      using errcode = '42501';
  end if;
  if new.end_date < new.start_date then
    raise exception 'end_date must be on or after start_date' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger activities_guard before update on public.activities
  for each row execute function public.guard_activity_update();

create or replace function public.guard_activity_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null then
    if not public.is_supervisor() then
      new.owner_id := auth.uid();
    end if;
    new.legacy_id := null;
  end if;
  if new.end_date < new.start_date then
    raise exception 'end_date must be on or after start_date' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger activities_guard_insert before insert on public.activities
  for each row execute function public.guard_activity_insert();

-- Remove participants left without responses.
create or replace function public.cleanup_orphan_participants() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.participants p
   where not exists (select 1 from public.responses r where r.participant_id = p.id)
     and p.activity_id in (select distinct activity_id from deleted_rows);
  return null;
end $$;
create trigger responses_cleanup_participants after delete on public.responses
  referencing old table as deleted_rows
  for each statement execute function public.cleanup_orphan_participants();

-- ---------- Row Level Security ----------
alter table public.profiles              enable row level security;
alter table public.activities            enable row level security;
alter table public.participants          enable row level security;
alter table public.questionnaire_links   enable row level security;
alter table public.responses             enable row level security;
alter table public.questionnaire_versions enable row level security;
alter table public.translation_overrides enable row level security;
alter table public.translation_history   enable row level security;
alter table public.app_settings          enable row level security;
alter table public.audit_logs            enable row level security;
alter table public.rate_limits           enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_supervisor());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Policies on activities evaluate the row itself (a sub-query would not see a row inserted by the same statement).
create policy activities_select on public.activities for select to authenticated
  using ((owner_id = auth.uid() and public.is_active_user()) or public.is_supervisor());
create policy activities_insert on public.activities for insert to authenticated
  with check (public.is_active_user() and (owner_id = auth.uid() or public.is_supervisor()));
create policy activities_update on public.activities for update to authenticated
  using ((owner_id = auth.uid() and public.is_active_user()) or public.is_supervisor())
  with check ((owner_id = auth.uid() and public.is_active_user()) or public.is_supervisor());
create policy activities_delete on public.activities for delete to authenticated
  using ((owner_id = auth.uid() and public.is_active_user()) or public.is_supervisor());

create policy participants_select on public.participants for select to authenticated
  using (public.can_access_activity(activity_id));

create policy links_select on public.questionnaire_links for select to authenticated
  using (public.can_access_activity(activity_id));
create policy links_update on public.questionnaire_links for update to authenticated
  using (public.can_access_activity(activity_id)) with check (public.can_access_activity(activity_id));

create policy responses_select on public.responses for select to authenticated
  using (public.can_access_activity(activity_id));
create policy responses_delete on public.responses for delete to authenticated
  using (public.can_access_activity(activity_id));

create policy qv_select on public.questionnaire_versions for select to anon, authenticated using (true);
create policy tr_select on public.translation_overrides for select to anon, authenticated using (true);
create policy trh_select on public.translation_history for select to authenticated using (public.is_supervisor());
create policy settings_select on public.app_settings for select to authenticated using (true);
create policy audit_select on public.audit_logs for select to authenticated using (public.is_supervisor());
-- rate_limits: no policy → no direct access.

-- ---------- grants ----------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, surname, organization) on public.profiles to authenticated;
grant select, delete on public.activities to authenticated;
grant insert (owner_id, name, school, country, region, location, study_objects, study_type, context, characteristics,
              other, has_disabled_participants, start_date, end_date, sessions, planned_participants)
  on public.activities to authenticated;
grant update (owner_id, name, school, country, region, location, study_objects, study_type, context, characteristics,
              other, has_disabled_participants, start_date, end_date, sessions, planned_participants)
  on public.activities to authenticated;
grant select on public.participants to authenticated;
grant select on public.questionnaire_links to authenticated;
grant update (is_active, revoked_at) on public.questionnaire_links to authenticated;
grant select, delete on public.responses to authenticated;
grant select on public.questionnaire_versions to anon, authenticated;
grant select on public.translation_overrides to anon, authenticated;
grant select on public.translation_history to authenticated;
grant select on public.app_settings to authenticated;
grant select on public.audit_logs to authenticated;

-- helpers used inside policies must be executable by the caller
grant execute on function public.is_supervisor(), public.is_active_user(), public.can_access_activity(uuid),
  public.current_aal(), public.valid_answer_array(smallint[], int, int, int),
  public.has_second_ges_link(text[], text), public.instruments_for_link(text[], text, text)
  to authenticated;
grant execute on function public.valid_answer_array(smallint[], int, int, int),
  public.has_second_ges_link(text[], text), public.instruments_for_link(text[], text, text) to anon;

-- Functions created later are not executable by default (PUBLIC execute is a GLOBAL default: revoke it globally).
alter default privileges revoke execute on functions from public;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
