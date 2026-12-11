-- Discover feeds: official management events and verified game-win announcements.
create table if not exists public.talkzy_official_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (length(trim(event_name)) between 1 and 120),
  description text not null default '',
  poster_url text,
  background_url text,
  border_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  duration text not null default '7_days' check (duration in ('7_days','1_month')),
  gifts jsonb not null default '[]'::jsonb,
  rules text not null default '',
  top_rewards jsonb not null default '[]'::jsonb,
  milestones jsonb not null default '[]'::jsonb,
  status text not null default 'draft' check (status in ('draft','published','completed','cancelled')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index if not exists talkzy_official_events_live_idx
  on public.talkzy_official_events(status, starts_at, ends_at);
alter table public.talkzy_official_events enable row level security;
revoke all on public.talkzy_official_events from anon, authenticated;
grant all on public.talkzy_official_events to service_role;

create table if not exists public.talkzy_game_win_announcements (
  id uuid primary key default gen_random_uuid(),
  game_name text not null,
  winner_user_id uuid references auth.users(id) on delete set null,
  winner_name text not null,
  winner_avatar_url text,
  game_symbol text,
  win_amount numeric(20,2) not null check (win_amount > 0),
  source_round_id text,
  verified boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_game_win_announcements_verified_idx
  on public.talkzy_game_win_announcements(verified, created_at desc);
alter table public.talkzy_game_win_announcements enable row level security;
revoke all on public.talkzy_game_win_announcements from anon, authenticated;
grant all on public.talkzy_game_win_announcements to service_role;
