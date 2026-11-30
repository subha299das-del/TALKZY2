-- Founder-queued Lucky Elephant special results.
-- Normal rounds continue to choose one of the eight individual foods at random.
-- Special results settle every winning bet in the matching food category.

alter table public.talkzy_lucky_elephant_clock
  add column if not exists pending_special_result text;

do $$
begin
  if not exists (select 1 from pg_constraint
    where conname='talkzy_lucky_elephant_clock_pending_special_result_check'
      and conrelid='public.talkzy_lucky_elephant_clock'::regclass) then
    alter table public.talkzy_lucky_elephant_clock
      add constraint talkzy_lucky_elephant_clock_pending_special_result_check
      check (pending_special_result is null or pending_special_result in ('Fruit Basket','Chicken Biryani'));
  end if;
end $$;

alter table public.talkzy_lucky_elephant_rounds
  drop constraint if exists talkzy_lucky_elephant_rounds_winning_food_check;
alter table public.talkzy_lucky_elephant_rounds
  add constraint talkzy_lucky_elephant_rounds_winning_food_check
  check (winning_food is null or winning_food in
    ('Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza','Fruit Basket','Chicken Biryani'));

create or replace function public.talkzy_lucky_elephant_set_next_special(p_result text)
returns jsonb language plpgsql set search_path='' as $$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_result is not null and p_result not in ('Fruit Basket','Chicken Biryani') then
    raise exception 'INVALID_SPECIAL_RESULT';
  end if;
  update public.talkzy_lucky_elephant_clock set pending_special_result=p_result where singleton=true;
  if not found then raise exception 'LUCKY_ELEPHANT_CLOCK_NOT_INITIALIZED'; end if;
  return jsonb_build_object('queued',p_result is not null,'next_special_result',p_result);
end $$;
revoke all on function public.talkzy_lucky_elephant_set_next_special(text) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_set_next_special(text) to service_role;

create or replace function public.talkzy_lucky_elephant_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare
  v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_current_no bigint; v_last_no bigint;
  v_start timestamptz; v_elapsed numeric; v_phase text; v_winner text; v_old_phase text; v_pending_special text;
  r public.talkzy_lucky_elephant_rounds; w record; v_balance bigint;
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

  for r in select * from public.talkzy_lucky_elephant_rounds where phase <> 'completed' order by round_number for update loop
    v_start:=v_epoch+((r.round_number-1)*interval '52 seconds');
    v_elapsed:=extract(epoch from (v_now-v_start));
    if v_elapsed<0 then continue; end if;
    v_old_phase:=r.phase; v_winner:=r.winning_food;
    if v_elapsed>=47 and v_winner is null then
      if r.round_number=v_current_no and v_pending_special is not null then
        v_winner:=v_pending_special;
        update public.talkzy_lucky_elephant_clock set pending_special_result=null where singleton=true;
        v_pending_special:=null;
      else
        v_winner:=(array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int];
      end if;
    end if;
    v_phase:=case when v_elapsed>=52 then 'completed' when v_elapsed>=47 then 'result' when v_elapsed>=37 then 'drawing' else 'betting' end;
    if r.phase is distinct from v_phase or r.winning_food is distinct from v_winner then
      update public.talkzy_lucky_elephant_rounds set phase=v_phase,winning_food=v_winner,
        bet_closes_at=v_start+interval '37 seconds',
        animation_ends_at=case when v_elapsed>=37 then v_start+interval '47 seconds' else null end,
        result_ends_at=case when v_elapsed>=47 then v_start+interval '52 seconds' else null end where id=r.id;
    end if;
    if v_winner is not null and v_old_phase not in ('result','completed') then
      for w in
        select user_id,sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
          when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end)::bigint payout
        from public.talkzy_lucky_elephant_bets where round_id=r.id and (
          food=v_winner
          or (v_winner='Fruit Basket' and food in ('Apple','Lemon','Strawberry','Mango'))
          or (v_winner='Chicken Biryani' and food in ('Chicken','Fish','Burger','Pizza'))
        ) group by user_id
      loop
        if w.payout>0 then
          insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
          update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now
            where user_id=w.user_id returning balance into v_balance;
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
      case when g.elapsed>=47 and g.round_no=v_current_no and v_pending_special is not null then v_pending_special
        when g.elapsed>=47 then (array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int]
        else null end
    from (select n as round_no,v_epoch+((n-1)*interval '52 seconds') as round_start,
      extract(epoch from (v_now-(v_epoch+((n-1)*interval '52 seconds')))) as elapsed
      from pg_catalog.generate_series(v_last_no+1,v_current_no) as n) g;
    if v_pending_special is not null and exists (
      select 1 from public.talkzy_lucky_elephant_rounds where round_number=v_current_no and winning_food=v_pending_special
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
end $$;
revoke all on function public.talkzy_lucky_elephant_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_advance_round() to service_role;

create or replace function public.talkzy_lucky_elephant_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare
  r public.talkzy_lucky_elephant_rounds; v_balance bigint; v_today bigint; v_bets jsonb;
  v_recent jsonb; v_leaders jsonb; v_win bigint:=0;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select * into r from public.talkzy_lucky_elephant_rounds
    where phase in ('betting','drawing','result') order by round_number desc limit 1;
  select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
  select coalesce(jsonb_object_agg(food,total),'{}'::jsonb) into v_bets
    from (select food,sum(amount)::bigint total from public.talkzy_lucky_elephant_bets
      where round_id=r.id and user_id=p_user_id group by food) b;

  if r.phase='result' and r.winning_food is not null then
    select coalesce(sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
      when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end),0)::bigint
      into v_win from public.talkzy_lucky_elephant_bets where round_id=r.id and user_id=p_user_id and (
        food=r.winning_food
        or (r.winning_food='Fruit Basket' and food in ('Apple','Lemon','Strawberry','Mango'))
        or (r.winning_food='Chicken Biryani' and food in ('Chicken','Fish','Burger','Pizza'))
      );
    select coalesce(jsonb_agg(jsonb_build_object('user_id',ranked.user_id,'display_name',ranked.display_name,
      'coins',ranked.coins,'rank',ranked.rank) order by ranked.rank),'[]'::jsonb) into v_leaders
    from (
      select totals.user_id,p.display_name,totals.coins,
        row_number() over(order by totals.coins desc,totals.user_id asc)::integer as rank
      from (
        select b.user_id,sum(b.amount * case b.food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
          when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end)::bigint as coins
        from public.talkzy_lucky_elephant_bets b where b.round_id=r.id and (
          b.food=r.winning_food
          or (r.winning_food='Fruit Basket' and b.food in ('Apple','Lemon','Strawberry','Mango'))
          or (r.winning_food='Chicken Biryani' and b.food in ('Chicken','Fish','Burger','Pizza'))
        ) group by b.user_id
      ) totals join public.talkzy_profiles p on p.id=totals.user_id
      order by totals.coins desc,totals.user_id asc limit 3
    ) ranked;
  else
    v_leaders:='[]'::jsonb;
  end if;

  select coalesce(sum(amount),0)::bigint into v_today from public.talkzy_coin_ledger
    where user_id=p_user_id and event_type='lucky_elephant_win'
      and created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(winning_food order by round_number desc),'[]'::jsonb) into v_recent
    from (select round_number,winning_food from public.talkzy_lucky_elephant_rounds
      where winning_food is not null order by round_number desc limit 8) recent;

  return jsonb_build_object(
    'round',case when r.id is null then null else jsonb_build_object('id',r.id,'number',r.round_number,
      'phase',r.phase,'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
      'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,'winning_food',r.winning_food) end,
    'balance',coalesce(v_balance,0),'today_wins',v_today,'my_bets',coalesce(v_bets,'{}'::jsonb),
    'my_winning_amount',v_win,'recent_winning_symbols',v_recent,'leaders',coalesce(v_leaders,'[]'::jsonb)
  );
end $$;
revoke all on function public.talkzy_lucky_elephant_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_get_state(uuid) to service_role;

create or replace function public.talkzy_lucky_elephant_get_history(p_user_id uuid,p_limit integer default 20,p_offset integer default 0)
returns jsonb language sql security invoker set search_path='' as $$
  with user_rounds as (
    select r.id,r.round_number,r.started_at,r.winning_food,
      coalesce(sum(b.total_amount * case b.food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
        when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end)
        filter (where b.food=r.winning_food
          or (r.winning_food='Fruit Basket' and b.food in ('Apple','Lemon','Strawberry','Mango'))
          or (r.winning_food='Chicken Biryani' and b.food in ('Chicken','Fish','Burger','Pizza'))),0)::bigint as winning_amount,
      jsonb_agg(jsonb_build_object('food',b.food,'amount',b.total_amount) order by b.food) as bets
    from public.talkzy_lucky_elephant_rounds r
    join (select round_id,food,sum(amount)::bigint total_amount from public.talkzy_lucky_elephant_bets
      where user_id=p_user_id group by round_id,food) b on b.round_id=r.id
    where r.phase='completed' or r.winning_food is not null
    group by r.id
  )
  select coalesce(jsonb_agg(jsonb_build_object('round_number',round_number,'started_at',started_at,
    'winning_food',winning_food,'bets',bets,'winning_amount',winning_amount) order by round_number desc),'[]'::jsonb)
  from (select * from user_rounds order by round_number desc
    limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)) page;
$$;
revoke all on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) to service_role;
