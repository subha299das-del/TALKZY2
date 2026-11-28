-- Keep Royal Fruit Crown on one global clock and let the backend advance it
-- without requiring any player to be online. Phase boundaries are anchored to
-- the previous deadline so a backend restart does not stretch the round.
create or replace function public.talkzy_royal_fruit_advance_round()
returns jsonb
language plpgsql
set search_path=''
as $$
declare
  r public.talkzy_royal_fruit_rounds;
  f text;
  winner record;
  bal bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;

  -- Serialize round creation/advancement across multiple backend instances.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_royal_fruit_global_round'));

  select * into r
  from public.talkzy_royal_fruit_rounds
  where phase in ('betting','drawing','result')
  order by round_number desc
  limit 1
  for update;

  if not found then
    insert into public.talkzy_royal_fruit_rounds default values returning * into r;
  end if;

  -- Process every overdue phase in order. This also safely catches up after
  -- a short backend restart while preserving the universal 37/10/5 schedule.
  loop
    if r.phase='betting' and now() >= r.bet_closes_at then
      update public.talkzy_royal_fruit_rounds
      set phase='drawing',
          animation_ends_at=r.bet_closes_at + interval '10 seconds'
      where id=r.id
      returning * into r;

    elsif r.phase='drawing' and r.animation_ends_at is not null
      and now() >= r.animation_ends_at then
      f := coalesce(
        r.forced_fruit,
        (array['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'])
          [1 + floor(random()*8)::int]
      );

      update public.talkzy_royal_fruit_rounds
      set phase='result',
          winning_fruit=f,
          result_ends_at=r.animation_ends_at + interval '5 seconds'
      where id=r.id
      returning * into r;

      -- This transition is serialized and happens once per global round,
      -- so every winning account is settled exactly once.
      for winner in
        select user_id,
          sum(amount * case fruit
            when 'apple' then 5
            when 'mango' then 5
            when 'orange' then 5
            when 'grapes' then 40
            when 'watermelon' then 5
            when 'cherries' then 25
            when 'pineapple' then 15
            when 'strawberry' then 10
            else 0
          end)::bigint as total
        from public.talkzy_royal_fruit_bets
        where round_id=r.id and fruit=f
        group by user_id
      loop
        if winner.total > 0 then
          insert into public.talkzy_wallets(user_id,balance)
          values(winner.user_id,0)
          on conflict(user_id) do nothing;

          update public.talkzy_wallets
          set balance=balance+winner.total, updated_at=now()
          where user_id=winner.user_id
          returning balance into bal;

          insert into public.talkzy_coin_ledger(
            user_id,amount,balance_after,event_type,reference_id,note
          ) values (
            winner.user_id,winner.total,bal,'fruit_crown_win',r.id,
            'Royal Fruit Crown winning payout'
          );
        end if;
      end loop;

    elsif r.phase='result' and r.result_ends_at is not null
      and now() >= r.result_ends_at then
      update public.talkzy_royal_fruit_rounds
      set phase='completed'
      where id=r.id;

      -- Next global round starts exactly when the previous result window ends.
      insert into public.talkzy_royal_fruit_rounds(started_at,bet_closes_at)
      values(r.result_ends_at,r.result_ends_at + interval '37 seconds')
      returning * into r;

    else
      exit;
    end if;
  end loop;

  return jsonb_build_object(
    'round_id',r.id,
    'phase',r.phase,
    'round_number',r.round_number,
    'started_at',r.started_at,
    'bet_closes_at',r.bet_closes_at,
    'animation_ends_at',r.animation_ends_at,
    'result_ends_at',r.result_ends_at,
    'winning_fruit',r.winning_fruit
  );
end
$$;

revoke all on function public.talkzy_royal_fruit_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_royal_fruit_advance_round() to service_role;
