-- Ensure overdue Ruby Jackpot rounds are settled even after the app has been offline,
-- and reveal the server-selected symbol only once the wheel phase has begun.
create or replace function public.talkzy_ruby_jackpot_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare
  v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_no bigint;
  v_last bigint; r public.talkzy_ruby_jackpot_rounds; w record; v_balance bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_ruby_jackpot_global_round'));
  select epoch_at into v_epoch from public.talkzy_ruby_jackpot_clock where singleton=true for update;
  if v_epoch is null then raise exception 'RUBY_JACKPOT_CLOCK_NOT_INITIALIZED'; end if;
  v_no:=greatest(1,floor(extract(epoch from (v_now-v_epoch))/24)::bigint+1);
  select coalesce(max(round_number),0) into v_last from public.talkzy_ruby_jackpot_rounds;
  if v_no>v_last then
    perform pg_catalog.setval(pg_catalog.pg_get_serial_sequence('public.talkzy_ruby_jackpot_rounds','round_number'),greatest(v_last,1),v_last>0);
    insert into public.talkzy_ruby_jackpot_rounds
      (round_number,daily_round_number,started_at,bet_closes_at,animation_ends_at,result_ends_at,phase,winning_symbol)
    select g.n,
      ((select count(*)::integer from public.talkzy_ruby_jackpot_rounds x
        where (x.started_at at time zone 'Asia/Kolkata')::date=(g.start_at at time zone 'Asia/Kolkata')::date)
       + row_number() over (partition by (g.start_at at time zone 'Asia/Kolkata')::date order by g.n)::integer),
      g.start_at,g.start_at+interval '14 seconds',g.start_at+interval '20 seconds',
      g.start_at+interval '24 seconds',
      case when g.elapsed>=24 then 'completed' when g.elapsed>=20 then 'result'
           when g.elapsed>=14 then 'drawing' else 'betting' end,
      (array['🍉','🥭','🍉','🥭','🍉','🥭','🍉','🥭','77'])[1+floor(random()*9)::integer]
    from (
      select n, v_epoch+((n-1)*interval '24 seconds') start_at,
        extract(epoch from (v_now-(v_epoch+((n-1)*interval '24 seconds')))) elapsed
      from pg_catalog.generate_series(v_last+1,v_no) n
    ) g
    on conflict(started_at) do nothing;
  end if;
  for r in select * from public.talkzy_ruby_jackpot_rounds
    where round_number<=v_no and (phase<>'completed' or settled_at is null)
    order by round_number for update
  loop
    update public.talkzy_ruby_jackpot_rounds
      set phase=case when v_now>=result_ends_at then 'completed'
                     when v_now>=animation_ends_at then 'result'
                     when v_now>=bet_closes_at then 'drawing' else 'betting' end
      where id=r.id;
    if v_now>=r.animation_ends_at and r.settled_at is null then
      for w in
        select user_id,sum(amount * case symbol when '77' then 7 else 2 end)::bigint payout
        from public.talkzy_ruby_jackpot_bets
        where round_id=r.id and symbol=r.winning_symbol group by user_id
      loop
        if w.payout>0 then
          insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
          update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now
            where user_id=w.user_id returning balance into v_balance;
          insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
            values(w.user_id,w.payout,v_balance,'ruby_jackpot_win',r.id,'Ruby Jackpot winning payout');
        end if;
      end loop;
      update public.talkzy_ruby_jackpot_rounds set settled_at=v_now where id=r.id and settled_at is null;
    end if;
  end loop;
  select * into r from public.talkzy_ruby_jackpot_rounds
    where started_at<=v_now and result_ends_at>v_now order by round_number desc limit 1;
  if r.id is null then select * into r from public.talkzy_ruby_jackpot_rounds order by round_number desc limit 1; end if;
  return jsonb_build_object('id',r.id,'number',r.round_number,'daily_round_number',r.daily_round_number,
    'phase',r.phase,'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
    'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,
    'winning_symbol',case when r.phase in ('drawing','result','completed') then r.winning_symbol else null end);
end $$;
revoke all on function public.talkzy_ruby_jackpot_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_advance_round() to service_role;

create or replace function public.talkzy_ruby_jackpot_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_ruby_jackpot_rounds; v_balance bigint; v_today bigint; v_bets jsonb; v_recent jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  select * into r from public.talkzy_ruby_jackpot_rounds where phase<>'completed' order by round_number desc limit 1;
  select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
  select coalesce(jsonb_object_agg(symbol,total),'{}'::jsonb) into v_bets
    from (select symbol,sum(amount)::bigint total from public.talkzy_ruby_jackpot_bets
      where round_id=r.id and user_id=p_user_id group by symbol) b;
  select coalesce(sum(amount),0)::bigint into v_today from public.talkzy_coin_ledger
    where user_id=p_user_id and event_type='ruby_jackpot_win'
      and created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(symbol order by round_number desc),'[]'::jsonb) into v_recent
    from (select round_number,winning_symbol symbol from public.talkzy_ruby_jackpot_rounds
      where phase in ('result','completed') order by round_number desc limit 8) q;
  return jsonb_build_object(
    'round',case when r.id is null then null else jsonb_build_object(
      'id',r.id,'number',r.round_number,'daily_round_number',r.daily_round_number,'phase',r.phase,
      'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,
      'result_ends_at',r.result_ends_at,
      'winning_symbol',case when r.phase in ('drawing','result','completed') then r.winning_symbol else null end) end,
    'balance',coalesce(v_balance,0),'today_wins',v_today,'my_bets',coalesce(v_bets,'{}'::jsonb),
    'recent_results',coalesce(v_recent,'[]'::jsonb));
end $$;
revoke all on function public.talkzy_ruby_jackpot_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_get_state(uuid) to service_role;
