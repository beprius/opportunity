-- =====================================================================================
-- OPPORTUNITY 2.0 — core relational schema
-- Translation of the original MongoDB models (InefBack/api/models/*.js) into PostgreSQL.
-- Standard SQL / PostgreSQL only. Supabase-specific objects: auth.users, auth.uid(), auth.jwt().
-- =====================================================================================

-- ---------- helpers ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Checks a numeric answer array: exact length and every element in [lo, hi].
create or replace function public.valid_answer_array(arr smallint[], len int, lo int, hi int)
returns boolean language sql immutable as $$
  select arr is null
      or (array_ndims(arr) = 1 and cardinality(arr) = len
          and not exists (select 1 from unnest(arr) v where v is null or v < lo or v > hi));
$$;

-- ---------- profiles (original User model) ----------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  name          text not null default '' check (char_length(name) <= 120),
  surname       text not null default '' check (char_length(surname) <= 120),
  organization  text not null default '' check (char_length(organization) <= 200),
  role          text not null default 'user' check (role in ('user', 'supervisor')),
  validated     boolean not null default false,          -- mirrors auth.users.email_confirmed_at
  is_active     boolean not null default true,           -- deactivation instead of deletion
  legacy_id     text unique,                             -- original MongoDB ObjectId
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

comment on table public.profiles is 'Researchers (original User). Credentials live in auth.users (Supabase Auth).';

-- ---------- activities (original Activity model) ----------
create table public.activities (
  id                        uuid primary key default gen_random_uuid(),
  legacy_id                 text unique,
  owner_id                  uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  name                      text not null check (char_length(btrim(name)) between 1 and 200),
  school                    text not null check (char_length(btrim(school)) between 1 and 200),
  country                   text not null check (char_length(btrim(country)) between 1 and 120),
  region                    text not null check (char_length(btrim(region)) between 1 and 120),
  location                  text not null check (char_length(btrim(location)) between 1 and 120),
  study_objects             text[] not null
    check (cardinality(study_objects) >= 1
           and study_objects <@ array['social_inclusion', 'gender_inequality', 'GES']::text[]),
  study_type                text not null check (study_type in ('traditional', 'sport')),
  context                   text not null check (context in ('session_or_game', 'didactic', 'festival', 'championship')),
  characteristics           text not null default '' check (char_length(characteristics) <= 4000),
  other                     text not null default '' check (char_length(other) <= 4000),
  has_disabled_participants boolean not null,            -- original `disabled`
  start_date                date not null,
  end_date                  date not null,
  activity_type             smallint,                    -- original `activityType` (unused by the UI, kept for legacy data)
  sessions                  integer not null default 1 check (sessions between 1 and 100),
  planned_participants      integer not null check (planned_participants between 0 and 100000),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);
create index activities_owner_idx on public.activities (owner_id);
create index activities_start_idx on public.activities (start_date desc);
create trigger activities_updated_at before update on public.activities
  for each row execute function public.set_updated_at();

-- ---------- participants (implicit in the original: identifier + birthDate) ----------
create table public.participants (
  id          uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  code        text not null check (char_length(code) = 4 and code = lower(code) and code = btrim(code)),
  birth_date  date not null check (birth_date >= date '1900-01-01'),
  created_at  timestamptz not null default now(),
  unique (activity_id, code, birth_date)
);
comment on table public.participants is
  'Pseudonymous participant of ONE activity: 4-character code + birth date (original identification scheme). No names.';

-- ---------- questionnaire links (QR codes) ----------
create table public.questionnaire_links (
  id          uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities (id) on delete cascade,
  kind        text not null check (kind in ('main', 'ges')),
  token       text not null unique default replace(gen_random_uuid()::text, '-', ''),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  revoked_at  timestamptz
);
create unique index questionnaire_links_one_active on public.questionnaire_links (activity_id, kind) where is_active;

-- ---------- responses (original Response model) ----------
create table public.responses (
  id                    uuid primary key default gen_random_uuid(),
  legacy_id             text unique,
  activity_id           uuid not null references public.activities (id) on delete cascade,
  participant_id        uuid not null references public.participants (id) on delete no action,
  link_id               uuid references public.questionnaire_links (id) on delete set null,
  submitted_at          timestamptz not null default now(),     -- original createdAt
  updated_at            timestamptz not null default now(),
  lang                  text not null check (lang in ('en', 'es', 'ca', 'fr', 'it', 'pt', 'hr', 'pl', 'ru', 'ar')),
  first_time            boolean not null,
  gender                text not null check (gender in ('male', 'female', 'nonbinary', 'non_binary')),
  birth_country         text not null check (char_length(birth_country) between 1 and 120),
  father_birth_country  text not null check (char_length(father_birth_country) between 1 and 120),
  mother_birth_country  text not null check (char_length(mother_birth_country) between 1 and 120),
  mother_tongue         text not null check (char_length(mother_tongue) between 1 and 120),
  difficulty            smallint not null check (difficulty between 0 and 4),
  ges                   smallint[] check (public.valid_answer_array(ges, 5, 1, 7)),
  ges_observations      text check (char_length(ges_observations) <= 4000),
  catch                 smallint[] check (public.valid_answer_array(catch, 19, 0, 4)),
  natgen                smallint[] check (public.valid_answer_array(natgen, 15, 0, 4)),
  item_variant          text check (item_variant in ('young-sport', 'young-games', 'adult-sport', 'adult-games')),
  questionnaire_version text not null default 'OPP-1.0.0',
  i18n_revision         bigint,
  client_submission_id  uuid unique,
  -- Proposal D-08: explicit phase/session, informative only. Results are still computed with the original rules.
  declared_phase        text check (declared_phase in ('PRE', 'POST')),
  declared_session      integer check (declared_session >= 1),
  source                text not null default 'questionnaire' check (source in ('questionnaire', 'legacy_import', 'manual')),
  constraint responses_has_instrument check (ges is not null or catch is not null or natgen is not null)
);
create index responses_activity_idx on public.responses (activity_id, submitted_at);
create index responses_participant_idx on public.responses (participant_id, submitted_at);
create trigger responses_updated_at before update on public.responses
  for each row execute function public.set_updated_at();

-- ---------- questionnaire versions (reproducibility) ----------
create table public.questionnaire_versions (
  id           text primary key,          -- e.g. 'CATCH@1.0.0'
  instrument   text not null check (instrument in ('CATCH', 'NATGEN', 'GES')),
  version      text not null,
  item_count   integer not null,
  min_code     integer not null,
  max_code     integer not null,
  definition   jsonb not null,
  released_at  timestamptz not null default now(),
  unique (instrument, version)
);

-- ---------- translations edited from the panel ----------
create table public.translation_overrides (
  lang        text not null check (lang in ('en', 'es', 'ca', 'fr', 'it', 'pt', 'hr', 'pl', 'ru', 'ar')),
  key         text not null check (char_length(key) between 1 and 200),
  value       text not null check (char_length(value) <= 20000),
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now(),
  primary key (lang, key)
);

create table public.translation_history (
  id            bigint generated always as identity primary key,
  lang          text not null,
  key           text not null,
  old_value     text,
  new_value     text,
  is_scientific boolean not null,
  changed_by    uuid references public.profiles (id) on delete set null,
  changed_at    timestamptz not null default now()
);
create index translation_history_key_idx on public.translation_history (lang, key, changed_at desc);

-- ---------- application settings (single row) ----------
create table public.app_settings (
  id                           boolean primary key default true check (id),
  require_supervisor_mfa       boolean not null default true,
  legacy_links_enabled         boolean not null default true,
  submissions_per_minute_link  integer not null default 120 check (submissions_per_minute_link > 0),
  submissions_per_minute_ip    integer not null default 30 check (submissions_per_minute_ip > 0),
  response_retention_months    integer check (response_retention_months is null or response_retention_months >= 12),
  audit_retention_months       integer check (audit_retention_months is null or audit_retention_months >= 12),
  i18n_revision                bigint not null default 0,
  updated_at                   timestamptz not null default now()
);
insert into public.app_settings (id) values (true);

-- ---------- audit log ----------
create table public.audit_logs (
  id          bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id    uuid,
  actor_role  text,
  action      text not null,
  entity      text not null,
  entity_id   text,
  activity_id uuid,
  details     jsonb not null default '{}'::jsonb
);
create index audit_logs_occurred_idx on public.audit_logs (occurred_at desc);
create index audit_logs_entity_idx on public.audit_logs (entity, entity_id);

-- ---------- rate limiting for public endpoints ----------
create table public.rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, window_start)
);
