-- Count normal room gifts and room-scope Lucky Bags toward room EXP.
create or replace function public.talkzy_room_level_apply_exp(p_room_id uuid,p_coins bigint)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_level smallint; v_exp bigint; v_remainder integer; v_total bigint; v_next_level smallint; v_now timestamptz:=now(); v_expires timestamptz; i integer;
begin
 if p_room_id is null or p_coins is null or p_coins<=0 then raise exception 'INVALID_ROOM_LEVEL_EXP'; end if;
 select room_level,room_exp,room_exp_coin_remainder,room_level_expires_at into v_level,v_exp,v_remainder,v_expires from public.talkzy_rooms where id=p_room_id for update;
 if not found then raise exception 'ROOM_NOT_FOUND'; end if;
 v_now:=now(); v_level:=coalesce(v_level,0); v_exp:=coalesce(v_exp,0); v_remainder:=coalesce(v_remainder,0);
 if v_level>0 and v_expires is not null and v_expires<=v_now then
   if v_level>1 and v_exp<public.talkzy_room_level_required_exp(v_level) then v_level:=1; end if;
   v_exp:=0; v_remainder:=0; v_expires:=null;
 end if;
 v_total:=v_remainder+p_coins; v_exp:=v_exp+(v_total/10); v_remainder:=(v_total%10)::integer; v_next_level:=v_level;
 for i in (v_level+1)..6 loop if v_exp>=public.talkzy_room_level_required_exp(i::smallint) then v_next_level:=i::smallint; end if; end loop;
 if v_next_level>v_level then
   update public.talkzy_rooms set room_level=v_next_level,room_exp=0,room_exp_coin_remainder=0,room_level_cycle_started_at=v_now,room_level_expires_at=v_now+interval '30 days',room_level_updated_at=v_now where id=p_room_id;
 else
   update public.talkzy_rooms set room_level=v_level,room_exp=v_exp,room_exp_coin_remainder=v_remainder,
     room_level_cycle_started_at=case when v_level>0 and (room_level_cycle_started_at is null or v_expires is null) then v_now else room_level_cycle_started_at end,
     room_level_expires_at=case when v_level>0 and (v_expires is null or v_expires<=v_now) then v_now+interval '30 days' else room_level_expires_at end,
     room_level_updated_at=v_now where id=p_room_id;
 end if;
end; $$;
create or replace function public.talkzy_room_level_on_gift()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin perform public.talkzy_room_level_apply_exp(new.room_id,new.total_coins); return new; end; $$;
create or replace function public.talkzy_room_level_on_lucky_bag()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin if new.scope='room' then perform public.talkzy_room_level_apply_exp(new.room_id,new.total_coins); end if; return new; end; $$;
drop trigger if exists talkzy_room_level_after_gift on public.talkzy_room_gift_transactions;
create trigger talkzy_room_level_after_gift after insert on public.talkzy_room_gift_transactions for each row execute function public.talkzy_room_level_on_gift();
drop trigger if exists talkzy_room_level_after_lucky_bag on public.talkzy_lucky_bags;
create trigger talkzy_room_level_after_lucky_bag after insert on public.talkzy_lucky_bags for each row execute function public.talkzy_room_level_on_lucky_bag();
revoke all on function public.talkzy_room_level_apply_exp(uuid,bigint) from public,anon,authenticated;
revoke all on function public.talkzy_room_level_on_gift() from public,anon,authenticated;
revoke all on function public.talkzy_room_level_on_lucky_bag() from public,anon,authenticated;