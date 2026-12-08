-- Match the Room Level reference: sub-10 coins are discarded per gift event;
-- an expired level drops by one tier if it did not meet the previous tier's
-- EXP requirement during its 30-day validity period.
create or replace function public.talkzy_room_level_apply_exp(p_room_id uuid,p_coins bigint)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_level smallint; v_exp bigint; v_next_level smallint; v_now timestamptz:=now(); v_expires timestamptz; v_retain_exp bigint; i integer;
begin
 if p_room_id is null or p_coins is null or p_coins<=0 then raise exception 'INVALID_ROOM_LEVEL_EXP'; end if;
 select room_level,room_exp,room_level_expires_at into v_level,v_exp,v_expires from public.talkzy_rooms where id=p_room_id for update;
 if not found then raise exception 'ROOM_NOT_FOUND'; end if;
 v_level:=coalesce(v_level,0); v_exp:=coalesce(v_exp,0);
 if v_level>0 and v_expires is not null and v_expires<=v_now then
   v_retain_exp:=case when v_level>1 then public.talkzy_room_level_required_exp((v_level-1)::smallint) else 0 end;
   if v_level>1 and v_exp<v_retain_exp then v_level:=v_level-1; end if;
   v_exp:=0;
   update public.talkzy_rooms set room_level=v_level,room_exp=0,room_exp_coin_remainder=0,
     room_level_cycle_started_at=v_now,room_level_expires_at=v_now+interval '30 days',room_level_updated_at=v_now
   where id=p_room_id;
 end if;
 -- Each gift event is rounded independently; no fractional coin carry-over.
 v_exp:=v_exp+(p_coins/10);
 v_next_level:=v_level;
 for i in (v_level+1)..6 loop
   if v_exp>=public.talkzy_room_level_required_exp(i::smallint) then v_next_level:=i::smallint; end if;
 end loop;
 if v_next_level>v_level then
   update public.talkzy_rooms set room_level=v_next_level,room_exp=0,room_exp_coin_remainder=0,
     room_level_cycle_started_at=v_now,room_level_expires_at=v_now+interval '30 days',room_level_updated_at=v_now
   where id=p_room_id;
 elsif v_level=0 then
   update public.talkzy_rooms set room_exp=v_exp,room_exp_coin_remainder=0,room_level_updated_at=v_now where id=p_room_id;
 else
   update public.talkzy_rooms set room_level=v_level,room_exp=v_exp,room_exp_coin_remainder=0,room_level_updated_at=v_now where id=p_room_id;
 end if;
end; $$;

create or replace function public.talkzy_room_level_process_expiry(p_room_id uuid)
returns table(id uuid,room_level smallint,room_exp bigint,room_exp_coin_remainder smallint,room_level_expires_at timestamptz,room_level_cycle_started_at timestamptz,room_level_updated_at timestamptz)
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_room public.talkzy_rooms%rowtype; v_retain_exp bigint;
begin
 select * into v_room from public.talkzy_rooms where id=p_room_id for update;
 if not found then raise exception 'ROOM_NOT_FOUND'; end if;
 if v_room.room_level>0 and v_room.room_level_expires_at is not null and v_room.room_level_expires_at<=now() then
   v_retain_exp:=case when v_room.room_level>1 then public.talkzy_room_level_required_exp((v_room.room_level-1)::smallint) else 0 end;
   update public.talkzy_rooms set
     room_level=case when v_room.room_level>1 and v_room.room_exp<v_retain_exp then v_room.room_level-1 else v_room.room_level end,
     room_exp=0,room_exp_coin_remainder=0,room_level_cycle_started_at=now(),
     room_level_expires_at=now()+interval '30 days',room_level_updated_at=now()
   where id=p_room_id returning * into v_room;
 end if;
 return query select v_room.id,v_room.room_level,v_room.room_exp,v_room.room_exp_coin_remainder,v_room.room_level_expires_at,v_room.room_level_cycle_started_at,v_room.room_level_updated_at;
end; $$;
revoke all on function public.talkzy_room_level_apply_exp(uuid,bigint) from public,anon,authenticated;
revoke all on function public.talkzy_room_level_process_expiry(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_room_level_process_expiry(uuid) to service_role;
