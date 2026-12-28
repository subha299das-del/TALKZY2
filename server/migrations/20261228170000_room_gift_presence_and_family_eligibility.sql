-- Ensure room gifts are sent by a currently present participant, and only count
-- family progression when the sender is present as a room owner/admin/member.
-- A family member visiting another room as a tourist may still send a gift,
-- but that gift does not advance the family's shared Gold progress.
BEGIN;
CREATE OR REPLACE FUNCTION public.talkzy_room_gift_send(p_room_id uuid, p_user_id uuid, p_recipient_id uuid, p_gift_name text, p_quantity integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$ declare v_day date:=(now() at time zone 'Asia/Kolkata')::date; v_price bigint:=60000; v_total bigint; v_balance bigint; v_state public.talkzy_room_treasure_progress; v_transaction_id uuid; v_target bigint; v_level smallint; v_progress bigint; v_remaining bigint; v_slice bigint; v_sequence bigint; v_launches jsonb:='[]'::jsonb; begin if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if; if p_room_id is null or p_user_id is null or p_recipient_id is null or p_gift_name not in ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box') or p_quantity is null or p_quantity<1 or p_quantity>7777 then raise exception 'INVALID_GIFT'; end if; if not exists(select 1 from public.talkzy_rooms where id=p_room_id and status='active') then raise exception 'ROOM_UNAVAILABLE'; end if; if not exists(select 1 from public.talkzy_room_presence where room_id=p_room_id and user_id=p_user_id) then raise exception 'SENDER_NOT_PRESENT'; end if; if not exists(select 1 from public.talkzy_room_presence where room_id=p_room_id and user_id=p_recipient_id) then raise exception 'RECIPIENT_NOT_PRESENT'; end if; v_total:=p_quantity::bigint*v_price; insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing; select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update; if v_balance<v_total then raise exception 'INSUFFICIENT_COINS'; end if; update public.talkzy_wallets set balance=balance-v_total,updated_at=now() where user_id=p_user_id returning balance into v_balance; insert into public.talkzy_room_gift_transactions(room_id,sender_id,recipient_id,gift_name,quantity,unit_price,total_coins,day_ist) values(p_room_id,p_user_id,p_recipient_id,p_gift_name,p_quantity,v_price,v_total,v_day) returning id into v_transaction_id; insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note) values(p_user_id,-v_total,v_balance,'room_gift_send',v_transaction_id,p_gift_name||' x'||p_quantity||' sent in room'); insert into public.talkzy_room_treasure_progress(room_id,day_ist) values(p_room_id,v_day) on conflict(room_id) do nothing; select * into v_state from public.talkzy_room_treasure_progress where room_id=p_room_id for update; if v_state.day_ist<>v_day then update public.talkzy_room_treasure_progress set day_ist=v_day,current_level=1,level_progress=0,daily_gift_total=0,updated_at=now() where room_id=p_room_id returning * into v_state; end if; v_level:=v_state.current_level; v_progress:=v_state.level_progress; v_sequence:=v_state.launch_sequence; v_remaining:=v_total; while v_remaining>0 loop v_target:=case v_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 when 4 then 36000000 else 50000000 end; v_slice:=least(v_remaining,v_target-v_progress); insert into public.talkzy_room_rocket_contributions(room_id,day_ist,launch_sequence,user_id,coins) values(p_room_id,v_day,v_sequence+1,p_user_id,v_slice) on conflict(room_id,day_ist,launch_sequence,user_id) do update set coins=public.talkzy_room_rocket_contributions.coins+excluded.coins; v_remaining:=v_remaining-v_slice; v_progress:=v_progress+v_slice; if v_progress>=v_target then v_sequence:=v_sequence+1; insert into public.talkzy_room_treasure_launches(room_id,day_ist,level,launch_sequence,triggered_by) values(p_room_id,v_day,v_level,v_sequence,p_user_id); v_launches:=v_launches||jsonb_build_array(jsonb_build_object('level',v_level,'launch_sequence',v_sequence)); v_level:=case when v_level=5 then 1 else v_level+1 end; v_progress:=0; end if; end loop; update public.talkzy_room_treasure_progress set day_ist=v_day,current_level=v_level,level_progress=v_progress,daily_gift_total=daily_gift_total+v_total,launch_sequence=v_sequence,updated_at=now() where room_id=p_room_id returning * into v_state; v_target:=case v_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 when 4 then 36000000 else 50000000 end; return jsonb_build_object('transaction_id',v_transaction_id,'balance',v_balance,'gift_total',v_total,'unit_price',v_price,'recipient_id',p_recipient_id,'current_level',v_level,'level_progress',v_progress,'daily_gift_total',v_state.daily_gift_total,'launch_sequence',v_sequence,'target',v_target,'launches',v_launches); end; $function$
;
CREATE OR REPLACE FUNCTION public.talkzy_accrue_family_gift_progress()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_family_id BIGINT;
  v_event_id BIGINT;
BEGIN
  SELECT fm.family_id INTO v_family_id
    FROM public.talkzy_family_members AS fm
   WHERE fm.user_id=NEW.sender_id
     AND fm.role IN ('owner','admin','member')
     AND EXISTS (
       SELECT 1
         FROM public.talkzy_room_presence AS presence
        WHERE presence.room_id=NEW.room_id
          AND presence.user_id=NEW.sender_id
          AND presence.presence_role IN ('owner','admin','member')
     )
   LIMIT 1;

  IF v_family_id IS NOT NULL THEN
    INSERT INTO public.talkzy_family_gift_events
      (family_id,sender_id,source_type,source_id,total_coins)
    VALUES(v_family_id,NEW.sender_id,TG_TABLE_NAME,NEW.id,NEW.total_coins)
    ON CONFLICT(source_type,source_id) DO NOTHING
    RETURNING id INTO v_event_id;

    IF v_event_id IS NOT NULL THEN
      INSERT INTO public.talkzy_family_progress(family_id,total_gold_coins,updated_at)
      VALUES(v_family_id,NEW.total_coins,now())
      ON CONFLICT(family_id) DO UPDATE
        SET total_gold_coins=public.talkzy_family_progress.total_gold_coins+EXCLUDED.total_gold_coins,
            updated_at=now();
    END IF;
  END IF;
  RETURN NEW;
END;
$function$
;
COMMIT;
