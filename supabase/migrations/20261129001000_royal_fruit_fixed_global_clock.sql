-- Make Royal Fruit Crown's 52-second global clock independent of any always-on app server.
-- The epoch is anchored to the currently active round so existing round numbers and bets remain valid.
create table if not exists public.talkzy_royal_fruit_clock (
  singleton boolean primary key default true check (singleton),
  epoch_at timestamptz not null,
  created_at timestamptz not null default now()
);

insert into public.talkzy_royal_fruit_clock(singleton, epoch_at)
select true,
  coalesce(
    (select r.started_at - ((r.round_number - 1) * interval '52 seconds')
     from public.talkzy_royal_fruit_rounds r order by r.round_number desc limit 1),
    now()
  )
on conflict (singleton) do nothing;

alter table public.talkzy_royal_fruit_clock enable row level security;
revoke all on public.talkzy_royal_fruit_clock from public, anon, authenticated;
grant all privileges on public.talkzy_royal_fruit_clock to service_role;

create or replace function public.talkzy_royal_fruit_advance_round()
returns jsonb
language plpgsql
set search_path=''
as $$
declare
  v_epoch timestamptz;
  v_now timestamptz := clock_timestamp();
  v_current_no bigint;
  v_last_no bigint;
  v_start timestamptz;
  v_elapsed numeric;
  v_phase text;
  v_winner_fruit text;
  v_old_phase text;
  r public.talkzy_royal_fruit_rounds;
  winner record;
  bal bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_royal_fruit_global_round'));

  select epoch_at into v_epoch
  from public.talkzy_royal_fruit_clock
  where singleton = true
  for update;
  if v_epoch is null then raise exception 'ROYAL_FRUIT_CLOCK_NOT_INITIALIZED'; end if;

  v_current_no := greatest(1, floor(extract(epoch from (v_now - v_epoch)) / 52)::bigint + 1);
  select coalesce(max(round_number), 0) into v_last_no from public.talkzy_royal_fruit_rounds;
  v_current_no := greatest(v_current_no, v_last_no);

  for r in
    select * from public.talkzy_royal_fruit_rounds
    where phase <> 'completed'
    order by round_number
    for update
  loop
    v_start := v_epoch + ((r.round_number - 1) * interval '52 seconds');
    v_elapsed := extract(epoch from (v_now - v_start));
    if v_elapsed < 0 then continue; end if;

    v_old_phase := r.phase;
    v_winner_fruit := r.winning_fruit;
    if v_elapsed >= 47 and v_winner_fruit is null then
      v_winner_fruit := coalesce(
        r.forced_fruit,
        (array['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'])
          [1 + floor(random() * 8)::int]
      );
    end if;

    v_phase := case
      when v_elapsed >= 52 then 'completed'
      when v_elapsed >= 47 then 'result'
      when v_elapsed >= 37 then 'drawing'
      else 'betting'
    end;

    if r.phase is distinct from v_phase
      or r.bet_closes_at is distinct from (v_start + interval '37 seconds')
      or r.animation_ends_at is distinct from (case when v_elapsed >= 37 then v_start + interval '47 seconds' else null end)
      or r.result_ends_at is distinct from (case when v_elapsed >= 47 then v_start + interval '52 seconds' else null end)
      or r.winning_fruit is distinct from v_winner_fruit
    then
      update public.talkzy_royal_fruit_rounds
      set phase = v_phase,
          bet_closes_at = v_start + interval '37 seconds',
          animation_ends_at = case when v_elapsed >= 37 then v_start + interval '47 seconds' else null end,
          result_ends_at = case when v_elapsed >= 47 then v_start + interval '52 seconds' else null end,
          winning_fruit = v_winner_fruit
      where id = r.id;
    end if;

    if v_winner_fruit is not null and v_old_phase <> 'result' and v_old_phase <> 'completed' then
      for winner in
        select b.user_id,
          sum(b.amount * case b.fruit
            when 'apple' then 5 when 'mango' then 5 when 'orange' then 5
            when 'grapes' then 40 when 'watermelon' then 5 when 'cherries' then 25
            when 'pineapple' then 15 when 'strawberry' then 10 else 0
          end)::bigint as total
        from public.talkzy_royal_fruit_bets b
        where b.round_id = r.id and b.fruit = v_winner_fruit
        group by b.user_id
      loop
        if winner.total > 0 then
          insert into public.talkzy_wallets(user_id, balance)
          values(winner.user_id, 0) on conflict(user_id) do nothing;
          update public.talkzy_wallets
          set balance = balance + winner.total, updated_at = v_now
          where user_id = winner.user_id returning balance into bal;
          insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
          values(winner.user_id,winner.total,bal,'fruit_crown_win',r.id,'Royal Fruit Crown winning payout');
        end if;
      end loop;
    end if;
  end loop;

  if v_current_no > v_last_no then
    perform pg_catalog.setval(
      pg_catalog.pg_get_serial_sequence('public.talkzy_royal_fruit_rounds', 'round_number'),
      greatest(v_last_no, 1),
      v_last_no > 0
    );
    insert into public.talkzy_royal_fruit_rounds(
      round_number,phase,started_at,bet_closes_at,animation_ends_at,result_ends_at,winning_fruit
    )
    select
      g.round_no,
      case when g.round_no < v_current_no then 'completed'
           when g.elapsed >= 47 then 'result'
           when g.elapsed >= 37 then 'drawing'
           else 'betting' end,
      g.round_start,
      g.round_start + interval '37 seconds',
      case when g.elapsed >= 37 then g.round_start + interval '47 seconds' else null end,
      case when g.elapsed >= 47 then g.round_start + interval '52 seconds' else null end,
      case when g.round_no < v_current_no or g.elapsed >= 47
        then (array['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'])
          [1 + floor(random() * 8)::int]
        else null end
    from (
      select n as round_no,
        v_epoch + ((n - 1) * interval '52 seconds') as round_start,
        extract(epoch from (v_now - (v_epoch + ((n - 1) * interval '52 seconds')))) as elapsed
      from pg_catalog.generate_series(v_last_no + 1, v_current_no) as n
    ) g;
  end if;

  select * into r from public.talkzy_royal_fruit_rounds
  where phase in ('betting','drawing','result')
  order by round_number desc limit 1;
  if r.id is null then raise exception 'ROYAL_FRUIT_ACTIVE_ROUND_MISSING'; end if;

  return jsonb_build_object(
    'round_id',r.id,'phase',r.phase,'round_number',r.round_number,
    'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
    'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,
    'winning_fruit',r.winning_fruit
  );
end;
$$;

revoke all on function public.talkzy_royal_fruit_advance_round() from public, anon, authenticated;
grant execute on function public.talkzy_royal_fruit_advance_round() to service_role;

-- A bet request reconciles the clock before choosing its round, so a delayed
-- client cannot place a bet after the global 37-second betting window closes.
create or replace function public.talkzy_royal_fruit_place_bet(
  p_user_id uuid,p_fruit text,p_amount bigint,p_request_key text
)
returns jsonb
language plpgsql
set search_path=''
as $$
declare
  r public.talkzy_royal_fruit_rounds;
  bal bigint;
  prior public.talkzy_royal_fruit_bets;
  accepted_bet_id uuid;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  if p_fruit not in ('apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry') then raise exception 'INVALID_FRUIT'; end if;
  if p_amount not in (100,500,1000,5000) then raise exception 'INVALID_BET_AMOUNT'; end if;
  if p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100 then raise exception 'INVALID_REQUEST_KEY'; end if;

  select * into prior from public.talkzy_royal_fruit_bets
  where user_id=p_user_id and request_key=p_request_key;
  if found then
    select balance into bal from public.talkzy_wallets where user_id=p_user_id;
    return jsonb_build_object('accepted',true,'duplicate',true,'round_id',prior.round_id,'balance',coalesce(bal,0));
  end if;

  perform public.talkzy_royal_fruit_advance_round();

  select * into r from public.talkzy_royal_fruit_rounds
  where phase='betting' order by round_number desc limit 1 for update;
  if not found or clock_timestamp()>=r.bet_closes_at then raise exception 'BETTING_CLOSED'; end if;

  select * into prior from public.talkzy_royal_fruit_bets
  where user_id=p_user_id and request_key=p_request_key;
  if found then
    select balance into bal from public.talkzy_wallets where user_id=p_user_id;
    return jsonb_build_object('accepted',true,'duplicate',true,'round_id',prior.round_id,'balance',coalesce(bal,0));
  end if;

  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into bal from public.talkzy_wallets where user_id=p_user_id for update;
  if bal<p_amount then raise exception 'INSUFFICIENT_COINS'; end if;

  update public.talkzy_wallets set balance=balance-p_amount,updated_at=clock_timestamp()
  where user_id=p_user_id returning balance into bal;

  insert into public.talkzy_royal_fruit_bets(round_id,user_id,fruit,amount,request_key)
  values(r.id,p_user_id,p_fruit,p_amount,p_request_key) returning id into accepted_bet_id;

  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
  values(p_user_id,-p_amount,bal,'fruit_crown_bet',accepted_bet_id,'Royal Fruit Crown bet: '||p_fruit);

  return jsonb_build_object('accepted',true,'duplicate',false,'round_id',r.id,'balance',bal);
end;
$$;

revoke all on function public.talkzy_royal_fruit_place_bet(uuid,text,bigint,text) from public, anon, authenticated;
grant execute on function public.talkzy_royal_fruit_place_bet(uuid,text,bigint,text) to service_role;
