-- App-wide Rocket launch ticker snapshots. A launch is visible to all signed-in
-- users on the main page and inside every room, including users outside the room.
create table if not exists public.talkzy_world_rocket_launches (
  launch_id uuid primary key references public.talkzy_room_treasure_launches(id) on delete cascade,
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  day_ist date not null,
  level smallint not null check (level between 1 and 5),
  launch_sequence bigint not null,
  triggered_by uuid not null references auth.users(id) on delete restrict,
  sender_name text not null default 'TALKZY User',
  sender_avatar_url text,
  room_talkzy_id text not null,
  room_name text not null,
  room_type text not null,
  room_status text not null,
  room_dp_url text,
  owner_id uuid not null,
  country_name text,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists talkzy_world_rocket_launches_created_idx
  on public.talkzy_world_rocket_launches(created_at desc);

alter table public.talkzy_world_rocket_launches enable row level security;
revoke all on public.talkzy_world_rocket_launches from public, anon, authenticated;
grant select on public.talkzy_world_rocket_launches to authenticated;

drop policy if exists "signed in users can read world rocket launches"
  on public.talkzy_world_rocket_launches;
create policy "signed in users can read world rocket launches"
  on public.talkzy_world_rocket_launches
  for select to authenticated
  using (true);

create or replace function public.talkzy_publish_world_rocket_launch()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_room public.talkzy_rooms%rowtype;
  v_sender public.talkzy_profiles%rowtype;
begin
  select * into v_room
  from public.talkzy_rooms
  where id = new.room_id;

  if not found then
    return new;
  end if;

  select * into v_sender
  from public.talkzy_profiles
  where id = new.triggered_by;

  insert into public.talkzy_world_rocket_launches (
    launch_id, room_id, day_ist, level, launch_sequence, triggered_by,
    sender_name, sender_avatar_url, room_talkzy_id, room_name, room_type,
    room_status, room_dp_url, owner_id, country_name, description, created_at
  ) values (
    new.id, new.room_id, new.day_ist, new.level, new.launch_sequence, new.triggered_by,
    coalesce(nullif(v_sender.display_name, ''), 'TALKZY User'), v_sender.avatar_url,
    v_room.room_talkzy_id::text, coalesce(v_room.room_name, 'Room'),
    coalesce(v_room.room_type, 'public'), coalesce(v_room.status, 'active'),
    v_room.room_dp_url, v_room.owner_id, v_room.country_name, v_room.description,
    new.created_at
  )
  on conflict (launch_id) do nothing;

  return new;
end;
$$;

revoke all on function public.talkzy_publish_world_rocket_launch() from public, anon, authenticated;

drop trigger if exists talkzy_publish_world_rocket_launch_trigger
  on public.talkzy_room_treasure_launches;
create trigger talkzy_publish_world_rocket_launch_trigger
  after insert on public.talkzy_room_treasure_launches
  for each row execute function public.talkzy_publish_world_rocket_launch();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'talkzy_world_rocket_launches'
  ) then
    alter publication supabase_realtime
      add table public.talkzy_world_rocket_launches;
  end if;
end $$;
