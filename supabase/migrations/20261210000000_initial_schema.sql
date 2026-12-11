begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  timezone text not null default 'UTC',
  purposes text[] not null default '{}',
  reflection_sync_consent boolean not null default false,
  reflection_sync_consented_at timestamptz,
  analytics_consent boolean not null default false,
  analytics_consented_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.brain_characters (
  id uuid primary key,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 24),
  character_variant text not null check (character_variant in ('pink','mint','yellow')),
  level integer check (level >= 1)
);

create table public.routines (
  id uuid primary key,
  owner_id uuid references public.profiles(id) on delete cascade,
  state_type text not null check (state_type in ('A','B','C','D','E')),
  title text not null,
  steps jsonb not null check (jsonb_typeof(steps) = 'array')
);
create unique index official_routine_state on public.routines(state_type) where owner_id is null;

create table public.activity_sessions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  routine_id uuid references public.routines(id) on delete set null,
  activity_type text not null check (activity_type in ('reset','breath','reflect','story','move','focus')),
  status text not null default 'in_progress' check (status in ('in_progress','completed','partial','abandoned')),
  origin text not null check (origin in ('guest','account')),
  started_at timestamptz not null,
  completed_at timestamptz,
  planned_seconds integer not null check (planned_seconds >= 0),
  active_seconds integer not null default 0 check (active_seconds >= 0),
  paused_seconds integer not null default 0 check (paused_seconds >= 0),
  before_score smallint check (before_score between 1 and 5),
  after_score smallint check (after_score between 1 and 5),
  readiness_response text check (readiness_response in ('ready','unsure','not_ready')),
  actual_work_started boolean,
  work_started_source text check (work_started_source in ('focus','prompt')),
  work_prompt_shown_at timestamptz,
  unique (id, user_id),
  check ((status = 'in_progress') = (completed_at is null)),
  check (completed_at >= started_at)
);
create index activity_sessions_user_time on public.activity_sessions(user_id, started_at desc);

create table public.session_steps (
  id uuid primary key,
  user_id uuid not null,
  session_id uuid not null,
  step_id text not null,
  status text not null check (status in ('completed','skipped')),
  active_seconds integer not null check (active_seconds >= 0),
  foreign key (session_id, user_id) references public.activity_sessions(id, user_id) on delete cascade,
  unique (session_id, step_id)
);
create index session_steps_user on public.session_steps(user_id);

create table public.focus_sessions (
  id uuid primary key,
  user_id uuid not null,
  reset_session_id uuid,
  planned_duration_seconds integer not null check (planned_duration_seconds > 0),
  planned_end_at timestamptz not null,
  paused_at timestamptz,
  paused_seconds integer not null default 0 check (paused_seconds >= 0),
  break_seconds integer not null default 0 check (break_seconds >= 0),
  foreign key (id, user_id) references public.activity_sessions(id, user_id) on delete cascade,
  foreign key (reset_session_id, user_id) references public.activity_sessions(id, user_id) on delete set null (reset_session_id)
);
create index focus_sessions_user on public.focus_sessions(user_id);

create table public.xp_transactions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('reset','breath','reflect','story','move','focus','first_activity')),
  source_id text not null,
  activity_day date not null,
  amount integer not null check (amount > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, source_type, source_id)
);
create index xp_transactions_daily on public.xp_transactions(user_id, activity_day, source_type);

create table public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  reminder_times time[] not null default '{}' check (cardinality(reminder_times) <= 3),
  frequency text not null default 'off' check (frequency in ('off','daily','weekdays'))
);

create table public.products (
  code text primary key,
  kind text not null check (kind = 'subscription'),
  price_krw integer not null check (price_krw > 0),
  period text not null check (period in ('month','year')),
  is_active boolean not null default true
);

create table public.subscriptions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_code text not null references public.products(code),
  status text not null check (status in ('trialing','active','canceled','expired','past_due')),
  is_test boolean not null default false,
  current_period_end timestamptz not null,
  unique (id, user_id)
);
create index subscriptions_user_expiry on public.subscriptions(user_id, current_period_end desc);

create table public.payments (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  subscription_id uuid,
  product_code text not null references public.products(code),
  provider_payment_id text not null unique,
  amount_krw integer not null check (amount_krw > 0),
  status text not null check (status in ('pending','paid','failed','refunded')),
  is_test boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (subscription_id, user_id) references public.subscriptions(id, user_id) on delete set null (subscription_id)
);
create index payments_user on public.payments(user_id);

create table public.webhook_events (
  event_id text primary key,
  received_at timestamptz not null default now()
);

create table public.analytics_events (
  id uuid primary key,
  anon_device_id uuid,
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  props jsonb not null default '{}' check (jsonb_typeof(props) = 'object'),
  occurred_at timestamptz not null,
  check (anon_device_id is not null or user_id is not null)
);
create index analytics_events_user_time on public.analytics_events(user_id, occurred_at desc);
create index analytics_events_device_time on public.analytics_events(anon_device_id, occurred_at desc);

create table public.stories (
  id text primary key,
  title text not null,
  estimated_seconds integer not null check (estimated_seconds > 0),
  is_premium boolean not null default false
);

create table public.story_contents (
  story_id text primary key references public.stories(id) on delete cascade,
  body text not null,
  question text not null
);

create table public.ambient_sounds (
  code text primary key,
  title text not null,
  media_url text,
  license_info text,
  is_active boolean not null default false,
  is_premium boolean not null default false,
  check (not is_active or code = 'white-noise' or (media_url is not null and license_info is not null))
);

create table public.encouragement_messages (
  id uuid primary key,
  body text not null unique
);

-- Client writes to session, balance, billing and analytics are deferred to validated RPCs.
do $$
declare table_name text;
begin
  foreach table_name in array array[
    'profiles','brain_characters','routines','activity_sessions','session_steps','focus_sessions',
    'xp_transactions','notification_preferences','products','subscriptions','payments','webhook_events',
    'analytics_events','stories','story_contents','ambient_sounds','encouragement_messages'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format('revoke all on public.%I from anon, authenticated', table_name);
  end loop;

  foreach table_name in array array[
    'brain_characters','activity_sessions','session_steps','focus_sessions','xp_transactions',
    'notification_preferences','subscriptions','payments','analytics_events'
  ] loop
    execute format('grant select on public.%I to authenticated', table_name);
    execute format('create policy own_read on public.%I for select to authenticated using (user_id = (select auth.uid()))', table_name);
  end loop;
end
$$;

grant select, insert (id, timezone, purposes), update (timezone, purposes) on public.profiles to authenticated;
create policy own_profile on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select on public.routines, public.products, public.stories, public.story_contents,
  public.ambient_sounds, public.encouragement_messages to anon, authenticated;
create policy routine_read on public.routines for select using (owner_id is null or owner_id = (select auth.uid()));
create policy product_read on public.products for select using (is_active);
create policy story_catalog_read on public.stories for select using (true);
create policy message_read on public.encouragement_messages for select using (true);

create function public.has_premium(uid uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(uid = auth.uid() and exists (
    select 1 from public.subscriptions
    where user_id = uid and status in ('active','canceled') and current_period_end > now()
  ), false);
$$;
revoke execute on function public.has_premium(uuid) from public;
grant execute on function public.has_premium(uuid) to anon, authenticated;

create policy story_body_read on public.story_contents for select using (
  exists (select 1 from public.stories where id = story_id and
    (not is_premium or (select public.has_premium(auth.uid()))))
);
create policy sound_read on public.ambient_sounds for select using (
  is_active and (not is_premium or (select public.has_premium(auth.uid())))
);

commit;
