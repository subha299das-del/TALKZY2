create schema if not exists private;
grant usage on schema private to authenticated;

create or replace function private.talkzy_can_start_room_game(p_room_id uuid, p_game_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.talkzy_rooms r
    where r.id = p_room_id
      and r.status = 'active'
      and p_game_name = any (array['Ludo','Carrom','Playcards – Breez','UNO','Monster Crush','Truth and Dare','Snakes and Ladders','Jackaroo','Brainstorm','29']::text[])
      and (
        r.owner_id = (select auth.uid())
        or exists (
          select 1 from public.talkzy_room_admins a
          where a.room_id = r.id and a.user_id = (select auth.uid())
        )
        or (
          exists (
            select 1 from public.talkzy_room_members m
            where m.room_id = r.id and m.user_id = (select auth.uid())
          )
          and coalesce((
            select s.game_start_permissions ->> p_game_name
            from public.talkzy_room_settings s
            where s.room_id = r.id
          ), 'owner_admins_only') = 'all_members'
        )
      )
  );
$$;

revoke all on function private.talkzy_can_start_room_game(uuid, text) from public, anon;
grant execute on function private.talkzy_can_start_room_game(uuid, text) to authenticated;

drop policy if exists "talkzy_room_games_send" on realtime.messages;
create policy "talkzy_room_games_send"
on realtime.messages
for insert
to authenticated
with check (
  extension = 'broadcast'
  and left(realtime.topic(), length('room-games-')) = 'room-games-'
  and realtime.messages.payload ->> 'roomId' = substring(realtime.topic() from length('room-games-') + 1)
  and realtime.messages.payload ->> 'userId' = (select auth.uid())::text
  and exists (
    select 1
    from public.talkzy_rooms r
    where r.id::text = substring(realtime.topic() from length('room-games-') + 1)
      and r.status = 'active'
      and (
        r.owner_id = (select auth.uid())
        or exists (
          select 1 from public.talkzy_room_members m
          where m.room_id = r.id and m.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.talkzy_room_admins a
          where a.room_id = r.id and a.user_id = (select auth.uid())
        )
        or exists (
          select 1 from public.talkzy_room_visitors v
          where v.room_id = r.id and v.user_id = (select auth.uid())
            and v.last_seen_at > now() - interval '5 minutes'
        )
      )
  )
  and (
    realtime.messages.payload ->> 'type' not in (
      'create_lobby','start_game','lobby_state','game_state','game_started','lobby_closed'
    )
    or (
      right(
        coalesce(realtime.messages.payload ->> 'lobbyId',''),
        length((select auth.uid())::text) + 1
      ) = '-' || (select auth.uid())::text
      and exists (
        select 1
        from public.talkzy_rooms r
        where r.id::text = substring(realtime.topic() from length('room-games-') + 1)
          and private.talkzy_can_start_room_game(
            r.id,
            coalesce(
              realtime.messages.payload ->> 'gameName',
              realtime.messages.payload ->> 'selected',
              realtime.messages.payload -> 'snapshot' ->> 'name'
            )
          )
      )
    )
  )
  and (
    realtime.messages.payload ->> 'type' not in ('join_game','game_action')
    or exists (
      select 1
      from public.talkzy_room_mic_seats s
      where s.room_id::text = substring(realtime.topic() from length('room-games-') + 1)
        and s.user_id = (select auth.uid())
    )
  )
  and (
    realtime.messages.payload ->> 'type' <> 'leave_game'
    or realtime.messages.payload ->> 'playerId' = (select auth.uid())::text
  )
);
