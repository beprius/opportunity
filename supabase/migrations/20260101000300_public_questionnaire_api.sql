-- =====================================================================================
-- Public questionnaire API (anonymous participants, no account).
-- Replaces the original unauthenticated endpoints GET /activities/:id, GET /responses/answered and
-- POST /responses, which exposed whole activities and previous answers of any participant.
-- Exposed operations return only what the questionnaire needs; writes are validated server-side.
-- =====================================================================================

-- Fixed-window rate limiter. Raises 'rate_limited' when the bucket exceeds p_limit hits per minute.
create or replace function public.hit_rate_limit(p_bucket text, p_limit integer) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_window timestamptz := date_trunc('minute', now());
  v_hits integer;
begin
  insert into public.rate_limits (bucket, window_start, hits) values (p_bucket, v_window, 1)
  on conflict (bucket, window_start) do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;
  if v_hits > p_limit then
    raise exception 'rate_limited' using errcode = 'P0429', hint = 'Too many requests, please wait a minute.';
  end if;
  -- opportunistic cleanup
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 hour';
  end if;
end $$;

-- Client IP as seen by PostgREST (Supabase sets request.headers). Only a hash is stored.
create or replace function public.request_ip_hash() returns text
language sql stable as $$
  select md5(coalesce(
    split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1),
    'unknown'));
$$;

create or replace function public.apply_public_rate_limits(p_link uuid, p_kind text) returns void
language plpgsql security definer set search_path = public as $$
declare s public.app_settings;
begin
  select * into s from public.app_settings where id;
  perform public.hit_rate_limit(p_kind || ':link:' || p_link::text, s.submissions_per_minute_link);
  perform public.hit_rate_limit(p_kind || ':ip:' || public.request_ip_hash(), s.submissions_per_minute_ip);
end $$;

-- Age rule of the original questionnaire (≤ 17 → young items). Birth date at 00:00 UTC.
create or replace function public.legacy_age(p_birth date, p_at timestamptz default now()) returns integer
language sql stable as $$
  select floor(abs(extract(epoch from (p_at - (p_birth::timestamp at time zone 'UTC')))) / 86400 / 365.25)::int;
$$;

create or replace function public.item_variant_for(p_birth date, p_study_type text, p_at timestamptz default now()) returns text
language sql stable as $$
  select (case when public.legacy_age(p_birth, p_at) <= 17 then 'young' else 'adult' end) || '-' ||
         (case when p_study_type = 'traditional' then 'games' else 'sport' end);
$$;

create or replace function public.resolve_active_link(p_token text) returns public.questionnaire_links
language plpgsql stable security definer set search_path = public as $$
declare l public.questionnaire_links;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{32}$' then
    raise exception 'invalid_link' using errcode = 'P0404';
  end if;
  select * into l from public.questionnaire_links where token = p_token and is_active;
  if not found then
    raise exception 'invalid_link' using errcode = 'P0404';
  end if;
  return l;
end $$;

-- What the questionnaire needs to render: instruments, item variant inputs. No personal data, no activity name.
create or replace function public.get_public_questionnaire(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  l public.questionnaire_links;
  a public.activities;
begin
  l := public.resolve_active_link(p_token);
  select * into a from public.activities where id = l.activity_id;
  return jsonb_build_object(
    'kind', l.kind,
    'study_type', a.study_type,
    'instruments', to_jsonb(public.instruments_for_link(a.study_objects, a.context, l.kind)),
    'questionnaire_version', 'OPP-1.0.0',
    'i18n_revision', (select i18n_revision from public.app_settings where id)
  );
end $$;

-- Original "alreadyAnswered": returns ONLY whether this code + birth date already answered in the activity.
-- Previous answers and personal data are never returned (they were in the original API).
create or replace function public.check_participant(p_token text, p_code text, p_birth_date date) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  l public.questionnaire_links;
  v_known boolean;
begin
  l := public.resolve_active_link(p_token);
  perform public.apply_public_rate_limits(l.id, 'check');
  select exists (
    select 1 from public.participants p
    where p.activity_id = l.activity_id and p.code = lower(btrim(p_code)) and p.birth_date = p_birth_date
      and exists (select 1 from public.responses r where r.participant_id = p.id)
  ) into v_known;
  return jsonb_build_object('known', v_known);
end $$;

-- Validated submission. Payload (jsonb):
--   client_submission_id uuid, code text(4), birth_date 'YYYY-MM-DD', lang, difficulty 0..4,
--   gender, birth_country, father_birth_country, mother_birth_country, mother_tongue  (new participants only),
--   catch int[19] 0..4, natgen int[15] 0..4, ges int[5] 1..7, ges_observations text
create or replace function public.submit_response(p_token text, p_payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  l public.questionnaire_links;
  a public.activities;
  v_instruments text[];
  v_code text := lower(btrim(coalesce(p_payload ->> 'code', '')));
  v_birth date;
  v_client uuid;
  v_existing uuid;
  v_participant uuid;
  v_prev public.responses;
  v_known boolean;
  v_ges smallint[];
  v_catch smallint[];
  v_natgen smallint[];
  v_id uuid;
  v_text_ok boolean;
begin
  l := public.resolve_active_link(p_token);

  begin
    v_client := nullif(p_payload ->> 'client_submission_id', '')::uuid;
    v_birth := (p_payload ->> 'birth_date')::date;
  exception when others then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'client_submission_id / birth_date';
  end;
  if v_client is null then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'client_submission_id required';
  end if;

  -- Idempotency: a re-sent submission returns the stored one (protection against double submission).
  select id into v_existing from public.responses where client_submission_id = v_client;
  if found then
    return jsonb_build_object('id', v_existing, 'duplicate', true);
  end if;

  perform public.apply_public_rate_limits(l.id, 'submit');
  select * into a from public.activities where id = l.activity_id;
  v_instruments := public.instruments_for_link(a.study_objects, a.context, l.kind);

  if char_length(v_code) <> 4 then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'code must have 4 characters';
  end if;
  if v_birth is null or v_birth < date '1900-01-01' or v_birth > current_date then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'birth_date';
  end if;
  if coalesce(p_payload ->> 'lang', '') not in ('en', 'es', 'ca', 'fr', 'it', 'pt', 'hr', 'pl', 'ru', 'ar') then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'lang';
  end if;
  if coalesce(p_payload ->> 'difficulty', '') !~ '^[0-4]$' then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'difficulty';
  end if;

  begin
    v_ges := case when 'GES' = any (v_instruments)
                  then array(select jsonb_array_elements_text(p_payload -> 'ges'))::smallint[] end;
    v_catch := case when 'CATCH' = any (v_instruments)
                    then array(select jsonb_array_elements_text(p_payload -> 'catch'))::smallint[] end;
    v_natgen := case when 'NATGEN' = any (v_instruments)
                     then array(select jsonb_array_elements_text(p_payload -> 'natgen'))::smallint[] end;
  exception when others then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'answers';
  end;
  -- every instrument of the link must be complete; instruments not in the link are ignored
  if ('GES' = any (v_instruments) and (v_ges is null or not public.valid_answer_array(v_ges, 5, 1, 7)))
     or ('CATCH' = any (v_instruments) and (v_catch is null or not public.valid_answer_array(v_catch, 19, 0, 4)))
     or ('NATGEN' = any (v_instruments) and (v_natgen is null or not public.valid_answer_array(v_natgen, 15, 0, 4))) then
    raise exception 'invalid_payload' using errcode = 'P0422', detail = 'incomplete answers';
  end if;

  -- participant (find or create); serialised per (activity, code, birth date)
  perform pg_advisory_xact_lock(hashtext(l.activity_id::text || v_code || v_birth::text));
  select id into v_participant from public.participants
   where activity_id = l.activity_id and code = v_code and birth_date = v_birth;
  if v_participant is null then
    insert into public.participants (activity_id, code, birth_date) values (l.activity_id, v_code, v_birth)
    returning id into v_participant;
  end if;
  select * into v_prev from public.responses where participant_id = v_participant order by submitted_at desc limit 1;
  v_known := found;

  if not v_known then
    v_text_ok := coalesce(p_payload ->> 'gender', '') in ('male', 'female', 'nonbinary')
      and char_length(btrim(coalesce(p_payload ->> 'birth_country', ''))) between 1 and 120
      and char_length(btrim(coalesce(p_payload ->> 'father_birth_country', ''))) between 1 and 120
      and char_length(btrim(coalesce(p_payload ->> 'mother_birth_country', ''))) between 1 and 120
      and char_length(btrim(coalesce(p_payload ->> 'mother_tongue', ''))) between 1 and 120;
    if not v_text_ok then
      raise exception 'invalid_payload' using errcode = 'P0422', detail = 'personal information';
    end if;
  end if;

  insert into public.responses (
    activity_id, participant_id, link_id, lang, first_time, gender, birth_country, father_birth_country,
    mother_birth_country, mother_tongue, difficulty, ges, ges_observations, catch, natgen, item_variant,
    questionnaire_version, i18n_revision, client_submission_id, source)
  values (
    l.activity_id, v_participant, l.id, p_payload ->> 'lang', not v_known,
    -- returning participants: the original prefilled (and hid) the personal step with the previous answers
    case when v_known then v_prev.gender else p_payload ->> 'gender' end,
    case when v_known then v_prev.birth_country else btrim(p_payload ->> 'birth_country') end,
    case when v_known then v_prev.father_birth_country else btrim(p_payload ->> 'father_birth_country') end,
    case when v_known then v_prev.mother_birth_country else btrim(p_payload ->> 'mother_birth_country') end,
    case when v_known then v_prev.mother_tongue else btrim(p_payload ->> 'mother_tongue') end,
    (p_payload ->> 'difficulty')::smallint,
    v_ges,
    case when v_ges is not null then left(coalesce(p_payload ->> 'ges_observations', ''), 4000) end,
    v_catch, v_natgen,
    public.item_variant_for(v_birth, a.study_type),
    'OPP-1.0.0',
    (select i18n_revision from public.app_settings where id),
    v_client, 'questionnaire')
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'duplicate', false);
exception
  when unique_violation then
    -- concurrent double submission with the same client id
    select id into v_existing from public.responses where client_submission_id = v_client;
    if v_existing is not null then
      return jsonb_build_object('id', v_existing, 'duplicate', true);
    end if;
    raise;
end $$;

-- Compatibility with QR codes printed by OPPORTUNITY 1.x: /q/<mongoObjectId>[/s]
create or replace function public.resolve_legacy_link(p_legacy_activity_id text, p_second boolean) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_token text;
begin
  if not (select legacy_links_enabled from public.app_settings where id) then
    return jsonb_build_object('token', null);
  end if;
  if p_legacy_activity_id !~ '^[0-9a-fA-F]{24}$' then
    return jsonb_build_object('token', null);
  end if;
  perform public.hit_rate_limit('legacy:ip:' || public.request_ip_hash(), 30);
  select l.token into v_token
    from public.activities a
    join public.questionnaire_links l on l.activity_id = a.id and l.is_active
   where a.legacy_id = lower(p_legacy_activity_id)
     and l.kind = case when p_second and public.has_second_ges_link(a.study_objects, a.context) then 'ges' else 'main' end;
  -- Original behaviour for '/s' on activities without second link: GES only. Not reproducible with a token;
  -- the main link is returned instead (documented in FEATURE_PARITY.md).
  return jsonb_build_object('token', v_token);
end $$;

grant execute on function public.get_public_questionnaire(text), public.check_participant(text, text, date),
  public.submit_response(text, jsonb), public.resolve_legacy_link(text, boolean) to anon, authenticated;
