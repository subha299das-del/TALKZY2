create table if not exists public.talkzy_room_chat_bans (
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  banned_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists talkzy_room_chat_bans_user_idx
  on public.talkzy_room_chat_bans(user_id);

alter table public.talkzy_room_chat_bans enable row level security;
revoke all on public.talkzy_room_chat_bans from public, anon, authenticated;
grant select, insert, update, delete on public.talkzy_room_chat_bans to service_role;

create or replace function public.talkzy_enforce_room_chat_ban()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_banned boolean := false;
begin
  select exists (
    select 1
    from public.talkzy_room_chat_bans b
    join public.talkzy_rooms r on r.id = b.room_id
    where b.room_id = new.room_id
      and b.user_id = new.sender_id
      and r.owner_id <> new.sender_id
      and not exists (
        select 1 from public.talkzy_room_admins a
        where a.room_id = new.room_id and a.user_id = new.sender_id
      )
  ) into v_banned;

  if v_banned then
    raise exception 'CHAT_BANNED' using errcode = '42501';
  end if;
  return new;
end
$function$;

drop trigger if exists talkzy_room_chat_ban_guard on public.talkzy_room_messages;
create trigger talkzy_room_chat_ban_guard
before insert on public.talkzy_room_messages
for each row execute function public.talkzy_enforce_room_chat_ban();

revoke all on function public.talkzy_enforce_room_chat_ban() from public, anon, authenticated;
grant execute on function public.talkzy_enforce_room_chat_ban() to service_role;
