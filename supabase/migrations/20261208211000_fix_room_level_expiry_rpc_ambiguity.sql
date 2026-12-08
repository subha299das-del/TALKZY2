-- Correct the output-column ambiguity in the atomic expiry RPC.
create or replace function public.talkzy_room_level_process_expiry(p_room_id uuid)
returns table(id uuid,room_level smallint,room_exp bigint,room_exp_coin_remainder smallint,room_level_expires_at timestamptz,room_level_cycle_started_at timestamptz,room_level_updated_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.talkzy_rooms%rowtype; v_retain_exp bigint;
begin
 select r.* into v_room from public.talkzy_rooms r where r.id=p_room_id for update;
 if not found then raise exception 'ROOM_NOT_FOUND'; end if;
 if v_room.room_level>0 and v_room.room_level_expires_at is not null and v_room.room_level_expires_at<=now() then
   v_retain_exp:=case when v_room.room_level>1 then public.talkzy_room_level_required_exp((v_room.room_level-1)::smallint) else 0 end;
   update public.talkzy_rooms as tr set
     room_level=case when v_room.room_level>1 and v_room.room_exp<v_retain_exp then v_room.room_level-1 else v_room.room_level end,
     room_exp=0,room_exp_coin_remainder=0,room_level_cycle_started_at=now(),
     room_level_expires_at=now()+interval '30 days',room_level_updated_at=now()
   where tr.id=p_room_id returning tr.* into v_room;
 end if;
 return query select v_room.id,v_room.room_level,v_room.room_exp,v_room.room_exp_coin_remainder,v_room.room_level_expires_at,v_room.room_level_cycle_started_at,v_room.room_level_updated_at;
end; $$;
revoke all on function public.talkzy_room_level_process_expiry(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_room_level_process_expiry(uuid) to service_role;
