create table if not exists public.talkzy_official_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (char_length(btrim(event_name)) between 1 and 120),
  poster_url text not null,
  background_url text,
  border_url text,
  duration text not null default '7_days' check (duration in ('7_days','1_month')),
  start_at timestamptz not null,
  end_at timestamptz not null,
  rules text not null default '',
  gifts jsonb not null default '[]'::jsonb,
  top_rewards jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','published','cancelled')),
  created_by text not null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index if not exists talkzy_official_events_status_start_idx
  on public.talkzy_official_events (status, start_at);

create index if not exists talkzy_official_events_published_idx
  on public.talkzy_official_events (published_at desc)
  where status = 'published';

alter table public.talkzy_official_events enable row level security;
revoke all on public.talkzy_official_events from anon, authenticated;
grant all on public.talkzy_official_events to service_role;
