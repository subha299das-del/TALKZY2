-- Recover every overdue 3 Patti round and make round transitions idempotent.
-- The server driver calls this function independently of individual players.
create or replace function public.talkzy_three_patti_advance(p_user_id uuid default null)
returns jsonb
language plpgsql
set search_path=''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_day date;
  v_midnight timestamptz;
  v_no integer;
  v_start timestamptz;
  v_elapsed numeric;
  r public.talkzy_three_patti_rounds;
  v_hands jsonb;
  v_winner text;
  b record;
  v_balance bigint;
  v_attempt integer;
  v_config_found boolean;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;

  v_day := (v_now at time zone 'Asia/Kolkata')::date;
  v_midnight := v_day::timestamp at time zone 'Asia/Kolkata';
  v_elapsed := greatest(0,extract(epoch from (v_now-v_midnight)));
  v_no := floor(v_elapsed/38.4)::integer+1;
  v_start := v_midnight + ((v_no-1)*interval '38.4 seconds');

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_three_patti_daily_clock'));

  -- Ensure the currently scheduled slot exists.
  insert into public.talkzy_three_patti_rounds(game_day,daily_round_number,started_at,phase)
  values(v_day,v_no,v_start,'betting')
  on conflict(game_day,daily_round_number) do nothing;

  -- Catch up all unfinished rounds in order. A delayed request or server restart
  -- must never strand bets in an old round.
  for r in
    select *
    from public.talkzy_three_patti_rounds
    where game_day=v_day and started_at<=v_now and phase<>'completed'
    order by daily_round_number
    for update
  loop
    v_elapsed := greatest(0,extract(epoch from (v_now-r.started_at)));

    if v_elapsed>=30 and r.phase='betting' then
      select case
        when selection_mode='fixed_seat' then fixed_seat
        else (array['A','B','C'])[1+floor(random()*3)::integer]
      end
      into v_winner
      from public.talkzy_three_patti_selection_config
      where id=true;
      get diagnostics v_attempt = row_count;
      v_config_found := v_attempt > 0;
      if not v_config_found or v_winner is null then
        v_winner := (array['A','B','C'])[1+floor(random()*3)::integer];
      end if;

      -- Deal until the selected seat is the sole highest-scoring hand.
      v_hands := null;
      for v_attempt in 1..2000 loop
        with shuffled as (
          select row_number() over(order by gen_random_uuid()) as pos, rank, suit
          from generate_series(2,14) as ranks(rank)
          cross join generate_series(1,4) as suits(suit)
        ), dealt as (
          select case when pos<=3 then 'A' when pos<=6 then 'B' else 'C' end as seat,
            (pos-1)%3 as card_pos,
            jsonb_build_object('rank',rank,'suit',suit) as card
          from shuffled where pos<=9
        ), hands as (
          select seat,jsonb_agg(card order by card_pos) as hand
          from dealt group by seat
        )
        select jsonb_object_agg(seat,hand) into v_hands from hands;

        if (
          select count(*) from (
            select seat,public.talkzy_three_patti_hand_score(hand) as score
            from jsonb_each(v_hands) e(seat,hand)
          ) scored
          where scored.score > public.talkzy_three_patti_hand_score(v_hands->v_winner)
        )=0
        and (
          select count(*) from (
            select seat,public.talkzy_three_patti_hand_score(hand) as score
            from jsonb_each(v_hands) e(seat,hand)
          ) scored
          where scored.score = public.talkzy_three_patti_hand_score(v_hands->v_winner)
        )=1 then
          exit;
        end if;
        v_hands := null;
      end loop;
      if v_hands is null then
        raise exception 'UNIQUE_WINNING_HAND_COULD_NOT_BE_DEALT';
      end if;

      r.result_nonce := encode(extensions.gen_random_bytes(32),'hex');
      r.result_commitment := encode(extensions.digest(convert_to(
        r.game_day::text||':'||r.daily_round_number::text||':'||v_winner||':'||
        v_hands::text||':'||r.result_nonce,'UTF8'),'sha256'),'hex');
      update public.talkzy_three_patti_rounds
        set phase='revealing',hands=v_hands,winning_seat=v_winner,
            result_nonce=r.result_nonce,result_commitment=r.result_commitment
        where id=r.id returning * into r;
    end if;

    if v_elapsed>=32.5 and r.phase='revealing' then
      update public.talkzy_three_patti_rounds set phase='highlight'
      where id=r.id returning * into r;
    end if;

    if v_elapsed>=33.4 and r.phase='highlight' then
      update public.talkzy_three_patti_rounds set phase='result'
      where id=r.id returning * into r;
    end if;

    if v_elapsed>=38.4 and r.phase='result' and not r.payout_settled then
      for b in
        select user_id,sum(amount)::bigint as stake
        from public.talkzy_three_patti_bets
        where round_id=r.id and seat=r.winning_seat
        group by user_id
      loop
        insert into public.talkzy_wallets(user_id,balance)
        values(b.user_id,0) on conflict(user_id) do nothing;

        update public.talkzy_wallets
        set balance=balance+(b.stake*29/10),updated_at=v_now
        where user_id=b.user_id returning balance into v_balance;

        insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
        values(b.user_id,b.stake*29/10,v_balance,'three_patti_win',r.id,
          '3 Patti winning payout at 2.9x');
      end loop;

      update public.talkzy_three_patti_rounds
      set payout_settled=true,phase='completed'
      where id=r.id returning * into r;
    end if;
  end loop;

  if p_user_id is not null then
    insert into public.talkzy_three_patti_presence(user_id,last_seen_at)
    values(p_user_id,v_now)
    on conflict(user_id) do update set last_seen_at=excluded.last_seen_at;
  end if;

  select * into r from public.talkzy_three_patti_rounds
  where game_day=v_day and daily_round_number=v_no;

  return jsonb_build_object(
    'round_id',r.id,
    'daily_round_number',r.daily_round_number,
    'game_day',r.game_day,
    'phase',r.phase,
    'started_at',r.started_at,
    'bet_closes_at',r.started_at+interval '30 seconds',
    'hands',case when r.phase in ('highlight','result','completed') then r.hands else null end,
    'winning_seat',case when r.phase in ('highlight','result','completed') then r.winning_seat else null end,
    'result_commitment',r.result_commitment,
    'result_nonce',case when r.phase in ('highlight','result','completed') then r.result_nonce else null end,
    'payout_multiplier',2.9
  );
end
$$;

revoke all on function public.talkzy_three_patti_advance(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_three_patti_advance(uuid) to service_role;
