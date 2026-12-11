-- Extend the existing official event feed schema and add verified win announcements.
alter table public.talkzy_official_events
  add column if not exists description text not null default '',
  add column if not exists updated_at timestamptz not null default now();

create index if not exists talkzy_official_events_live_idx
  on public.talkzy_official_events(status, start_at, end_at);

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
