create table if not exists public.talkzy_room_visit_events (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  entered_at timestamptz not null default now()
);

create index if not exists talkzy_room_visit_events_entered_at_idx
  on public.talkzy_room_visit_events (entered_at desc);

create index if not exists talkzy_room_visit_events_room_entered_idx
  on public.talkzy_room_visit_events (room_id, entered_at desc);

alter table public.talkzy_room_visit_events enable row level security;
revoke all on public.talkzy_room_visit_events from anon, authenticated;
grant all on public.talkzy_room_visit_events to service_role;
