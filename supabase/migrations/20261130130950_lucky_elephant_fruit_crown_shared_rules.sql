-- Bring Lucky Elephant's shared account, round display, history and daily leaderboard
-- behavior in line with Royal Fruit Crown while preserving its food and special-result rules.

create or replace function public.talkzy_lucky_elephant_stamp_payout_time()
returns trigger
language plpgsql
set search_path=''
as $$
declare v_result_at timestamptz;
begin
  if new.event_type='lucky_elephant_win' and new.reference_id is not null then
    select r.started_at + interval '47 seconds' into v_result_at
    from public.talkzy_lucky_elephant_rounds r where r.id=new.reference_id;
    if v_result_at is not null then new.created_at:=v_result_at; end if;
  end if;
  return new;
end;
$$;
revoke all on function public.talkzy_lucky_elephant_stamp_payout_time() from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_stamp_payout_time() to service_role;
drop trigger if exists talkzy_lucky_elephant_stamp_payout_time on public.talkzy_coin_ledger;
create trigger talkzy_lucky_elephant_stamp_payout_time
before insert on public.talkzy_coin_ledger
for each row when (new.event_type='lucky_elephant_win')
execute function public.talkzy_lucky_elephant_stamp_payout_time();

create or replace function public.talkzy_lucky_elephant_get_state(p_user_id uuid)
returns jsonb
language plpgsql
set search_path=''
as $$
declare
  r public.talkzy_lucky_elephant_rounds;
  v_balance bigint;
  v_today bigint;
  v_bets jsonb;
  v_recent jsonb;
  v_leaders jsonb;
  v_win bigint:=0;
  v_daily_round_number bigint;
  v_ist_day_start timestamptz;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  v_ist_day_start:=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select * into r from public.talkzy_lucky_elephant_rounds
    where phase in ('betting','drawing','result') order by round_number desc limit 1;
  select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
  select greatest(count(*),1)::bigint into v_daily_round_number from public.talkzy_lucky_elephant_rounds
    where started_at>=v_ist_day_start;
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

    select coalesce(jsonb_agg(jsonb_build_object(
      'user_id',ranked.user_id,'display_name',ranked.display_name,'talkzy_id',ranked.talkzy_id,
      'avatar_url',ranked.avatar_url,'coins',ranked.coins,'rank',ranked.rank
    ) order by ranked.rank),'[]'::jsonb) into v_leaders
    from (
      select totals.user_id,p.display_name,p.talkzy_id,p.avatar_url,totals.coins,
        row_number() over(order by totals.coins desc,totals.user_id asc)::integer as rank
      from (
        select b.user_id,
          sum(b.amount * case b.food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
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
    where user_id=p_user_id and event_type='lucky_elephant_win' and amount>0
      and created_at>=v_ist_day_start;
  select coalesce(jsonb_agg(winning_food order by started_at desc,round_number desc),'[]'::jsonb) into v_recent
    from (select round_number,started_at,winning_food from public.talkzy_lucky_elephant_rounds
      where winning_food is not null and phase in ('result','completed')
      order by started_at desc,round_number desc limit 8) recent;

  return jsonb_build_object(
    'round',case when r.id is null then null else jsonb_build_object(
      'id',r.id,'number',v_daily_round_number,'phase',r.phase,'started_at',r.started_at,
      'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,
      'result_ends_at',r.result_ends_at,'winning_food',r.winning_food) end,
    'daily_round_number',v_daily_round_number,
    'balance',coalesce(v_balance,0),'today_wins',coalesce(v_today,0),
    'my_bets',coalesce(v_bets,'{}'::jsonb),'my_winning_amount',v_win,
    'recent_winning_symbols',v_recent,'leaders',coalesce(v_leaders,'[]'::jsonb)
  );
end $$;
revoke all on function public.talkzy_lucky_elephant_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_get_state(uuid) to service_role;

create or replace function public.talkzy_lucky_elephant_get_history(
  p_user_id uuid,p_limit integer default 20,p_offset integer default 0
)
returns jsonb
language plpgsql
set search_path=''
as $$
declare result jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  select coalesce(jsonb_agg(row_data order by played_at desc,global_round_number desc),'[]'::jsonb)
  into result
  from (
    select r.started_at as played_at,r.round_number as global_round_number,
      jsonb_build_object(
        'round_number',r.daily_round_number,'started_at',r.started_at,
        'bets',coalesce(b.bets,'[]'::jsonb),'winning_food',r.winning_food,
        'winning_amount',nullif(coalesce(w.amount,0),0)
      ) as row_data
    from (
      select rounds.*,
        row_number() over(partition by (rounds.started_at at time zone 'Asia/Kolkata')::date
          order by rounds.started_at,rounds.round_number)::bigint as daily_round_number
      from public.talkzy_lucky_elephant_rounds rounds
    ) r
    join (select distinct round_id from public.talkzy_lucky_elephant_bets where user_id=p_user_id) mine
      on mine.round_id=r.id
    left join lateral (
      select jsonb_agg(jsonb_build_object('food',x.food,'amount',x.amount) order by x.food) as bets
      from (select food,sum(amount)::bigint as amount from public.talkzy_lucky_elephant_bets
        where round_id=r.id and user_id=p_user_id group by food) x
    ) b on true
    left join lateral (
      select sum(l.amount)::bigint as amount from public.talkzy_coin_ledger l
      where l.user_id=p_user_id and l.event_type='lucky_elephant_win'
        and l.reference_id=r.id and l.amount>0
    ) w on true
    where r.phase in ('result','completed') and r.winning_food is not null
    order by r.started_at desc,r.round_number desc
    limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)
  ) rows_page;
  return result;
end $$;
revoke all on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) to service_role;

create or replace function public.talkzy_lucky_elephant_get_daily_top_winners(p_limit integer default 10)
returns jsonb
language plpgsql
set search_path=''
as $$
declare result jsonb; ist_day_start timestamptz;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  ist_day_start:=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id',ranked.user_id,'display_name',ranked.display_name,'talkzy_id',ranked.talkzy_id,
    'avatar_url',ranked.avatar_url,'coins',ranked.coins,'rank',ranked.rank
  ) order by ranked.rank),'[]'::jsonb) into result
  from (
    select totals.user_id,p.display_name,p.talkzy_id,p.avatar_url,totals.coins,
      row_number() over(order by totals.coins desc,totals.first_win_at asc,totals.user_id asc)::integer as rank
    from (
      select l.user_id,sum(l.amount)::bigint as coins,min(l.created_at) as first_win_at
      from public.talkzy_coin_ledger l
      where l.event_type='lucky_elephant_win' and l.amount>0 and l.created_at>=ist_day_start
      group by l.user_id
    ) totals join public.talkzy_profiles p on p.id=totals.user_id
    order by totals.coins desc,totals.first_win_at asc,totals.user_id asc
    limit greatest(1,least(coalesce(p_limit,10),100))
  ) ranked;
  return result;
end $$;
revoke all on function public.talkzy_lucky_elephant_get_daily_top_winners(integer) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_get_daily_top_winners(integer) to service_role;
