-- Keep fractional coin totals within the active 30-day room-level cycle.
-- Any remainder below 10 is discarded when the cycle resets.
create or replace function public.talkzy_room_level_apply_exp(p_room_id uuid,p_coins bigint)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_level smallint; v_exp bigint; v_remainder integer; v_total bigint; v_next_level smallint; v_now timestamptz:=now(); v_expires timestamptz; v_retain_exp bigint; i integer;
begin
 if p_room_id is null or p_coins is null or p_coins<=0 then raise exception 'INVALID_ROOM_LEVEL_EXP'; end if;
 select room_level,room_exp,room_exp_coin_remainder,room_level_expires_at into v_level,v_exp,v_remainder,v_expires from public.talkzy_rooms where id=p_room_id for update;
 if not found then raise exception 'ROOM_NOT_FOUND'; end if;
 v_level:=coalesce(v_level,0); v_exp:=coalesce(v_exp,0); v_remainder:=coalesce(v_remainder,0);
 if v_level>0 and v_expires is not null and v_expires<=v_now then
   v_retain_exp:=case when v_level>1 then public.talkzy_room_level_required_exp((v_level-1)::smallint) else 0 end;
   if v_level>1 and v_exp<v_retain_exp then v_level:=v_level-1; end if;
   v_exp:=0; v_remainder:=0;
   update public.talkzy_rooms set room_level=v_level,room_exp=0,room_exp_coin_remainder=0,
     room_level_cycle_started_at=v_now,room_level_expires_at=v_now+interval '30 days',room_level_updated_at=v_now
   where id=p_room_id;
 end if;
 v_total:=v_remainder+p_coins;
 v_exp:=v_exp+(v_total/10);
 v_remainder:=(v_total%10)::integer;
 v_next_level:=v_level;
 for i in (v_level+1)..6 loop
   if v_exp>=public.talkzy_room_level_required_exp(i::smallint) then v_next_level:=i::smallint; end if;
 end loop;
 if v_next_level>v_level then
   update public.talkzy_rooms set room_level=v_next_level,room_exp=0,room_exp_coin_remainder=0,
     room_level_cycle_started_at=v_now,room_level_expires_at=v_now+interval '30 days',room_level_updated_at=v_now
   where id=p_room_id;
 elsif v_level=0 then
   update public.talkzy_rooms set room_exp=v_exp,room_exp_coin_remainder=v_remainder,room_level_updated_at=v_now where id=p_room_id;
 else
   update public.talkzy_rooms set room_level=v_level,room_exp=v_exp,room_exp_coin_remainder=v_remainder,room_level_updated_at=v_now where id=p_room_id;
 end if;
end; $$;
revoke all on function public.talkzy_room_level_apply_exp(uuid,bigint) from public,anon,authenticated;
