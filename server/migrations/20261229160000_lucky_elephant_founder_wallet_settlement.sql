-- Lucky Elephant: route accepted stakes through the Founder wallet and fund
-- winner payouts from that wallet. Existing historical records are preserved.
CREATE OR REPLACE FUNCTION public.talkzy_lucky_elephant_place_bet(p_user_id uuid, p_food text, p_amount bigint, p_request_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.talkzy_lucky_elephant_rounds; v_balance bigint; v_founder_id uuid; v_founder_balance bigint; prior public.talkzy_lucky_elephant_bets; v_id uuid;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 if p_user_id is null or p_food not in ('Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza')
   or p_amount not in (100,500,1000,5000) or p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100
 then raise exception 'INVALID_BET'; end if;
 select * into prior from public.talkzy_lucky_elephant_bets where user_id=p_user_id and request_key=p_request_key;
 if found then select balance into v_balance from public.talkzy_wallets where user_id=p_user_id;
   return jsonb_build_object('accepted',true,'duplicate',true,'balance',coalesce(v_balance,0)); end if;
 perform public.talkzy_lucky_elephant_advance_round();
 select * into r from public.talkzy_lucky_elephant_rounds where phase='betting' order by round_number desc limit 1 for update;
 if not found or clock_timestamp()>=r.bet_closes_at then raise exception 'BETTING_CLOSED'; end if;
 select id into v_founder_id from public.talkzy_profiles where talkzy_id='1357935' limit 1;
 if v_founder_id is null then raise exception 'LUCKY_ELEPHANT_FOUNDER_ACCOUNT_MISSING'; end if;
 insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
 insert into public.talkzy_wallets(user_id,balance) values(v_founder_id,0) on conflict(user_id) do nothing;
 perform 1 from public.talkzy_wallets where user_id in (p_user_id,v_founder_id) order by user_id for update;
 select balance into v_balance from public.talkzy_wallets where user_id=p_user_id;
 if v_balance<p_amount then raise exception 'INSUFFICIENT_COINS'; end if;
 update public.talkzy_wallets set balance=balance-p_amount,updated_at=clock_timestamp()
 where user_id=p_user_id returning balance into v_balance;
 update public.talkzy_wallets set balance=balance+p_amount,updated_at=clock_timestamp()
 where user_id=v_founder_id returning balance into v_founder_balance;
 insert into public.talkzy_lucky_elephant_bets(round_id,user_id,food,amount,request_key)
 values(r.id,p_user_id,p_food,p_amount,p_request_key) returning id into v_id;
 insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
 values(p_user_id,-p_amount,v_balance,'lucky_elephant_bet',v_id,'Lucky Elephant bet: '||p_food);
 insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
 values(v_founder_id,p_amount,v_founder_balance,'lucky_elephant_house_bet',v_id,'Lucky Elephant stake received');
 return jsonb_build_object('accepted',true,'duplicate',false,'balance',v_balance,'round_id',r.id);
end $function$
;

CREATE OR REPLACE FUNCTION public.talkzy_lucky_elephant_advance_round()
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_epoch timestamptz;
  v_now timestamptz:=clock_timestamp();
  v_current_no bigint;
  v_last_no bigint;
  v_start timestamptz;
  v_elapsed numeric;
  v_phase text;
  v_winner text;
  v_old_phase text;
  v_pending_special text;
  r public.talkzy_lucky_elephant_rounds;
  w record;
  v_balance bigint;
  v_founder_id uuid;
  v_founder_balance bigint;
  v_total_payout bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_lucky_elephant_global_round'));
  select epoch_at,pending_special_result into v_epoch,v_pending_special
    from public.talkzy_lucky_elephant_clock where singleton=true for update;
  if v_epoch is null then raise exception 'LUCKY_ELEPHANT_CLOCK_NOT_INITIALIZED'; end if;

  v_current_no:=greatest(1,floor(extract(epoch from (v_now-v_epoch))/52)::bigint+1);
  select coalesce(max(round_number),0) into v_last_no from public.talkzy_lucky_elephant_rounds;

  for r in select * from public.talkzy_lucky_elephant_rounds
    where phase <> 'completed' order by round_number for update
  loop
    v_start:=v_epoch+((r.round_number-1)*interval '52 seconds');
    v_elapsed:=extract(epoch from (v_now-v_start));
    if v_elapsed<0 then continue; end if;
    v_old_phase:=r.phase;
    v_winner:=r.winning_food;

    if v_elapsed>=47 and v_winner is null then
      if r.round_number=v_current_no and v_pending_special is not null then
        v_winner:=v_pending_special;
        update public.talkzy_lucky_elephant_clock set pending_special_result=null where singleton=true;
        v_pending_special:=null;
      else
        v_winner:=(array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int];
      end if;
    end if;

    v_phase:=case when v_elapsed>=52 then 'completed' when v_elapsed>=47 then 'result'
      when v_elapsed>=37 then 'drawing' else 'betting' end;
    if r.phase is distinct from v_phase or r.winning_food is distinct from v_winner then
      update public.talkzy_lucky_elephant_rounds set phase=v_phase,winning_food=v_winner,
        bet_closes_at=v_start+interval '37 seconds',
        animation_ends_at=case when v_elapsed>=37 then v_start+interval '47 seconds' else null end,
        result_ends_at=case when v_elapsed>=47 then v_start+interval '52 seconds' else null end
      where id=r.id;
    end if;

    if v_winner is not null and v_elapsed>=47 and v_old_phase not in ('result','completed') then
      select id into v_founder_id from public.talkzy_profiles where talkzy_id='1357935' limit 1;
      if v_founder_id is null then raise exception 'LUCKY_ELEPHANT_FOUNDER_ACCOUNT_MISSING'; end if;
      select coalesce(sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
        when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10
        when 'Burger' then 15 when 'Pizza' then 25 end),0)::bigint
      into v_total_payout
      from public.talkzy_lucky_elephant_bets
      where round_id=r.id and (
        food=v_winner
        or (v_winner='Fruit Basket' and food in ('Apple','Lemon','Strawberry','Mango'))
        or (v_winner='Chicken Biryani' and food in ('Chicken','Fish','Burger','Pizza'))
      );
      insert into public.talkzy_wallets(user_id,balance) values(v_founder_id,0) on conflict(user_id) do nothing;
      perform 1 from public.talkzy_wallets
      where user_id=v_founder_id or user_id in (
        select user_id from public.talkzy_lucky_elephant_bets
        where round_id=r.id and (
          food=v_winner
          or (v_winner='Fruit Basket' and food in ('Apple','Lemon','Strawberry','Mango'))
          or (v_winner='Chicken Biryani' and food in ('Chicken','Fish','Burger','Pizza'))
        )
      ) order by user_id for update;
      select balance into v_founder_balance from public.talkzy_wallets where user_id=v_founder_id;
      if v_founder_balance < v_total_payout then
        raise exception 'LUCKY_ELEPHANT_FOUNDER_INSUFFICIENT_COINS';
      end if;
      for w in
        select user_id,
          sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
            when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10
            when 'Burger' then 15 when 'Pizza' then 25 end)::bigint payout
        from public.talkzy_lucky_elephant_bets
        where round_id=r.id and (
          food=v_winner
          or (v_winner='Fruit Basket' and food in ('Apple','Lemon','Strawberry','Mango'))
          or (v_winner='Chicken Biryani' and food in ('Chicken','Fish','Burger','Pizza'))
        )
        group by user_id
      loop
        if w.payout>0 then
          update public.talkzy_wallets set balance=balance-w.payout,updated_at=v_now
            where user_id=v_founder_id returning balance into v_founder_balance;
          insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
          update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now
            where user_id=w.user_id returning balance into v_balance;
          insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
            values(v_founder_id,-w.payout,v_founder_balance,'lucky_elephant_house_payout',r.id,'Lucky Elephant winner payout funded');
          insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
            values(w.user_id,w.payout,v_balance,'lucky_elephant_win',r.id,'Lucky Elephant winning payout: '||v_winner);
        end if;
      end loop;
    end if;
  end loop;

  if v_current_no>v_last_no then
    perform pg_catalog.setval(pg_catalog.pg_get_serial_sequence('public.talkzy_lucky_elephant_rounds','round_number'),
      greatest(v_last_no,1),v_last_no>0);
    insert into public.talkzy_lucky_elephant_rounds(round_number,phase,started_at,bet_closes_at,animation_ends_at,result_ends_at,winning_food)
    select g.round_no,
      case when g.elapsed>=52 then 'completed' when g.elapsed>=47 then 'result' when g.elapsed>=37 then 'drawing' else 'betting' end,
      g.round_start,g.round_start+interval '37 seconds',
      case when g.elapsed>=37 then g.round_start+interval '47 seconds' else null end,
      case when g.elapsed>=47 then g.round_start+interval '52 seconds' else null end,
      case
        when g.elapsed>=47 and g.round_no=v_current_no and v_pending_special is not null then v_pending_special
        when g.elapsed>=47 then (array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int]
        else null
      end
    from (
      select n as round_no,v_epoch+((n-1)*interval '52 seconds') as round_start,
        extract(epoch from (v_now-(v_epoch+((n-1)*interval '52 seconds')))) as elapsed
      from pg_catalog.generate_series(v_last_no+1,v_current_no) as n
    ) g;
    if v_pending_special is not null and exists (
      select 1 from public.talkzy_lucky_elephant_rounds
      where round_number=v_current_no and winning_food=v_pending_special
    ) then
      update public.talkzy_lucky_elephant_clock set pending_special_result=null where singleton=true;
    end if;
  end if;

  select * into r from public.talkzy_lucky_elephant_rounds
    where phase in ('betting','drawing','result') order by round_number desc limit 1;
  if r.id is null then raise exception 'LUCKY_ELEPHANT_ACTIVE_ROUND_MISSING'; end if;
  return jsonb_build_object('id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,
    'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,
    'result_ends_at',r.result_ends_at,'winning_food',r.winning_food);
end $function$
;
