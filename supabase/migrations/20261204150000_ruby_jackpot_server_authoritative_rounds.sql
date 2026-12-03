-- Ruby Jackpot: server-authoritative global 24-second rounds.
-- 14s betting, 6s wheel animation, 4s result display. Result is fixed on the server
-- when the round row is created and is never chosen by a client.
create table if not exists public.talkzy_ruby_jackpot_clock (
  singleton boolean primary key default true check (singleton),
  epoch_at timestamptz not null
);
insert into public.talkzy_ruby_jackpot_clock(singleton,epoch_at)
values(true,clock_timestamp()) on conflict(singleton) do nothing;

create table if not exists public.talkzy_ruby_jackpot_rounds (
  id uuid primary key default gen_random_uuid(),
  round_number bigserial unique not null,
  daily_round_number integer not null,
  started_at timestamptz not null unique,
  bet_closes_at timestamptz not null,
  animation_ends_at timestamptz not null,
  result_ends_at timestamptz not null,
  phase text not null check (phase in ('betting','drawing','result','completed')),
  winning_symbol text not null check (winning_symbol in ('🍉','🥭','77')),
  settled_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_ruby_jackpot_rounds_phase_idx
  on public.talkzy_ruby_jackpot_rounds(phase,round_number desc);

create table if not exists public.talkzy_ruby_jackpot_bets (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_ruby_jackpot_rounds(id),
  user_id uuid not null references auth.users(id),
  symbol text not null check (symbol in ('🍉','🥭','77')),
  amount bigint not null check (amount in (1000,5000,10000,50000,100000,250000)),
  request_key text not null,
  created_at timestamptz not null default now(),
  unique(user_id,request_key)
);
create index if not exists talkzy_ruby_jackpot_bets_round_user_idx
  on public.talkzy_ruby_jackpot_bets(round_id,user_id);

alter table public.talkzy_ruby_jackpot_clock enable row level security;
alter table public.talkzy_ruby_jackpot_rounds enable row level security;
alter table public.talkzy_ruby_jackpot_bets enable row level security;
revoke all on public.talkzy_ruby_jackpot_clock,public.talkzy_ruby_jackpot_rounds,public.talkzy_ruby_jackpot_bets from public,anon,authenticated;
grant all on public.talkzy_ruby_jackpot_clock,public.talkzy_ruby_jackpot_rounds,public.talkzy_ruby_jackpot_bets to service_role;

create or replace function public.talkzy_ruby_jackpot_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare
  v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_no bigint;
  v_start timestamptz; v_last bigint; v_daily integer; v_symbol text;
  r public.talkzy_ruby_jackpot_rounds; w record; v_balance bigint;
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

  -- Bring all extant rounds to their clock-derived phase and settle each winner once.
  for r in select * from public.talkzy_ruby_jackpot_rounds
    where round_number<=v_no and phase<>'completed' order by round_number for update
  loop
    update public.talkzy_ruby_jackpot_rounds
      set phase=case when v_now>=result_ends_at then 'completed'
                     when v_now>=animation_ends_at then 'result'
                     when v_now>=bet_closes_at then 'drawing' else 'betting' end
      where id=r.id;
    if v_now>=r.animation_ends_at and r.settled_at is null then
      for w in
        select user_id,
          sum(amount * case symbol when '77' then 7 else 2 end)::bigint payout
        from public.talkzy_ruby_jackpot_bets
        where round_id=r.id and symbol=r.winning_symbol
        group by user_id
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
  if r.id is null then
    select * into r from public.talkzy_ruby_jackpot_rounds order by round_number desc limit 1;
  end if;
  return jsonb_build_object('id',r.id,'number',r.round_number,'daily_round_number',r.daily_round_number,
    'phase',r.phase,'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
    'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,
    'winning_symbol',case when r.phase in ('drawing','result','completed') then r.winning_symbol else null end);
end $$;
revoke all on function public.talkzy_ruby_jackpot_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_advance_round() to service_role;

create or replace function public.talkzy_ruby_jackpot_place_bet(
  p_user_id uuid,p_symbol text,p_amount bigint,p_request_key text
) returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_ruby_jackpot_rounds; v_balance bigint; prior public.talkzy_ruby_jackpot_bets; v_id uuid; v_refund bigint:=0;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  if p_user_id is null or p_symbol not in ('🍉','🥭','77')
    or p_amount not in (1000,5000,10000,50000,100000,250000)
    or p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100 then
    raise exception 'INVALID_BET';
  end if;
  select * into prior from public.talkzy_ruby_jackpot_bets where user_id=p_user_id and request_key=p_request_key;
  if found then
    select balance into v_balance from public.talkzy_wallets where user_id=p_user_id;
    return jsonb_build_object('accepted',true,'duplicate',true,'balance',coalesce(v_balance,0));
  end if;
  perform public.talkzy_ruby_jackpot_advance_round();
  select * into r from public.talkzy_ruby_jackpot_rounds
    where phase='betting' and started_at<=clock_timestamp() and bet_closes_at>clock_timestamp()
    order by round_number desc limit 1 for update;
  if not found then raise exception 'BETTING_CLOSED'; end if;
  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
  -- A fruit choice replaces the other fruit's stake; Lucky 77 remains independently selectable.
  if p_symbol in ('🍉','🥭') then
    select coalesce(sum(amount),0)::bigint into v_refund from public.talkzy_ruby_jackpot_bets
      where round_id=r.id and user_id=p_user_id and symbol in ('🍉','🥭') and symbol<>p_symbol;
    if v_refund>0 then
      delete from public.talkzy_ruby_jackpot_bets
        where round_id=r.id and user_id=p_user_id and symbol in ('🍉','🥭') and symbol<>p_symbol;
      update public.talkzy_wallets set balance=balance+v_refund,updated_at=clock_timestamp()
        where user_id=p_user_id returning balance into v_balance;
      insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
        values(p_user_id,v_refund,v_balance,'ruby_jackpot_bet_refund',r.id,'Ruby Jackpot fruit selection replaced');
    end if;
  end if;
  if v_balance<p_amount then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance=balance-p_amount,updated_at=clock_timestamp()
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_ruby_jackpot_bets(round_id,user_id,symbol,amount,request_key)
    values(r.id,p_user_id,p_symbol,p_amount,p_request_key) returning id into v_id;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,-p_amount,v_balance,'ruby_jackpot_bet',v_id,'Ruby Jackpot bet: '||p_symbol);
  return jsonb_build_object('accepted',true,'duplicate',false,'balance',v_balance,'round_id',r.id);
end $$;
revoke all on function public.talkzy_ruby_jackpot_place_bet(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_place_bet(uuid,text,bigint,text) to service_role;

create or replace function public.talkzy_ruby_jackpot_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_ruby_jackpot_rounds; v_balance bigint; v_today bigint; v_bets jsonb; v_recent jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  select * into r from public.talkzy_ruby_jackpot_rounds
    where phase<>'completed' order by round_number desc limit 1;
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
      'result_ends_at',r.result_ends_at,'winning_symbol',case when r.phase in ('result','completed') then r.winning_symbol else null end) end,
    'balance',coalesce(v_balance,0),'today_wins',v_today,'my_bets',coalesce(v_bets,'{}'::jsonb),
    'recent_results',coalesce(v_recent,'[]'::jsonb));
end $$;
revoke all on function public.talkzy_ruby_jackpot_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_get_state(uuid) to service_role;

create or replace function public.talkzy_ruby_jackpot_get_history(p_user_id uuid,p_limit integer default 30,p_offset integer default 0)
returns jsonb language plpgsql set search_path='' as $$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id',q.id,'round',q.daily_round_number,'result',q.winning_symbol,
      'bet',q.bet,'win',q.win,'created_at',q.created_at) order by q.round_number desc)
    from (
      select r.id,r.round_number,r.daily_round_number,r.winning_symbol,
        coalesce((select sum(b.amount) from public.talkzy_ruby_jackpot_bets b where b.round_id=r.id and b.user_id=p_user_id),0)::bigint bet,
        coalesce((select sum(b.amount * case b.symbol when '77' then 7 else 2 end)
          from public.talkzy_ruby_jackpot_bets b where b.round_id=r.id and b.user_id=p_user_id and b.symbol=r.winning_symbol),0)::bigint win,
        r.started_at created_at
      from public.talkzy_ruby_jackpot_rounds r where r.phase in ('result','completed')
      order by r.round_number desc limit greatest(1,least(coalesce(p_limit,30),100)) offset greatest(0,coalesce(p_offset,0))
    ) q
  ),'[]'::jsonb);
end $$;
revoke all on function public.talkzy_ruby_jackpot_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_get_history(uuid,integer,integer) to service_role;
