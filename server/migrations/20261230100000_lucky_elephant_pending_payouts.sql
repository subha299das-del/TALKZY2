-- Preserve Lucky Elephant round progression when the Founder wallet cannot
-- fund every winning payout immediately. Unfunded amounts are queued and paid
-- atomically as funds become available; no winning payout is discarded.
CREATE TABLE IF NOT EXISTS public.talkzy_lucky_elephant_pending_payouts (
  round_id uuid NOT NULL REFERENCES public.talkzy_lucky_elephant_rounds(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  payout bigint NOT NULL CHECK (payout > 0),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(round_id,user_id)
);
REVOKE ALL ON TABLE public.talkzy_lucky_elephant_pending_payouts FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.talkzy_lucky_elephant_process_pending_payouts()
RETURNS integer
LANGUAGE plpgsql
SET search_path=''
AS $function$
DECLARE
  v_founder_id uuid;
  v_founder_balance bigint;
  v_user_balance bigint;
  p record;
  v_paid integer := 0;
BEGIN
  IF coalesce(auth.jwt()->>'role','') <> 'service_role' THEN
    RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED' USING errcode='42501';
  END IF;
  SELECT id INTO v_founder_id FROM public.talkzy_profiles WHERE talkzy_id='1357935' LIMIT 1;
  IF v_founder_id IS NULL THEN RETURN 0; END IF;
  FOR p IN
    SELECT round_id,user_id,payout FROM public.talkzy_lucky_elephant_pending_payouts
    ORDER BY created_at,round_id,user_id FOR UPDATE SKIP LOCKED
  LOOP
    PERFORM 1 FROM public.talkzy_wallets WHERE user_id IN (v_founder_id,p.user_id)
      ORDER BY user_id FOR UPDATE;
    SELECT balance INTO v_founder_balance FROM public.talkzy_wallets WHERE user_id=v_founder_id;
    IF coalesce(v_founder_balance,0) < p.payout THEN
      CONTINUE;
    END IF;
    INSERT INTO public.talkzy_wallets(user_id,balance) VALUES(p.user_id,0)
      ON CONFLICT(user_id) DO NOTHING;
    UPDATE public.talkzy_wallets SET balance=balance-p.payout,updated_at=clock_timestamp()
      WHERE user_id=v_founder_id RETURNING balance INTO v_founder_balance;
    UPDATE public.talkzy_wallets SET balance=balance+p.payout,updated_at=clock_timestamp()
      WHERE user_id=p.user_id RETURNING balance INTO v_user_balance;
    INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
      VALUES(v_founder_id,-p.payout,v_founder_balance,'lucky_elephant_house_payout',p.round_id,
        'Lucky Elephant queued winner payout funded');
    INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
      VALUES(p.user_id,p.payout,v_user_balance,'lucky_elephant_win',p.round_id,
        'Lucky Elephant queued winning payout');
    DELETE FROM public.talkzy_lucky_elephant_pending_payouts
      WHERE round_id=p.round_id AND user_id=p.user_id;
    v_paid:=v_paid+1;
  END LOOP;
  RETURN v_paid;
END
$function$;
REVOKE ALL ON FUNCTION public.talkzy_lucky_elephant_process_pending_payouts() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.talkzy_lucky_elephant_process_pending_payouts() TO service_role;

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
        INSERT INTO public.talkzy_lucky_elephant_pending_payouts(round_id,user_id,payout)
        SELECT r.id,b.user_id,
          sum(b.amount * CASE b.food WHEN 'Chicken' THEN 45 WHEN 'Apple' THEN 5 WHEN 'Lemon' THEN 5
            WHEN 'Strawberry' THEN 5 WHEN 'Mango' THEN 5 WHEN 'Fish' THEN 10
            WHEN 'Burger' THEN 15 WHEN 'Pizza' THEN 25 END)::bigint
        FROM public.talkzy_lucky_elephant_bets b
        WHERE b.round_id=r.id AND (
          b.food=v_winner
          OR (v_winner='Fruit Basket' AND b.food IN ('Apple','Lemon','Strawberry','Mango'))
          OR (v_winner='Chicken Biryani' AND b.food IN ('Chicken','Fish','Burger','Pizza'))
        )
        GROUP BY b.user_id
        ON CONFLICT(round_id,user_id) DO NOTHING;
      ELSE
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
      END IF;
    end if;
  end loop;

  PERFORM public.talkzy_lucky_elephant_process_pending_payouts();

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

REVOKE ALL ON FUNCTION public.talkzy_lucky_elephant_advance_round() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.talkzy_lucky_elephant_advance_round() TO service_role;
