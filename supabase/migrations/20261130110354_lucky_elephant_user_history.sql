-- Return only the authenticated user's own Lucky Elephant round and bet history.
create or replace function public.talkzy_lucky_elephant_get_history(
  p_user_id uuid,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  with user_rounds as (
    select r.id, r.round_number, r.started_at, r.winning_food,
      coalesce(sum(b.total_amount * case b.food
        when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
        when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10
        when 'Burger' then 15 when 'Pizza' then 25 end)
        filter (where b.food = r.winning_food), 0)::bigint as winning_amount,
      jsonb_agg(jsonb_build_object('food', b.food, 'amount', b.total_amount)
        order by b.food) as bets
    from public.talkzy_lucky_elephant_rounds r
    join (
      select round_id, food, sum(amount)::bigint as total_amount
      from public.talkzy_lucky_elephant_bets
      where user_id = p_user_id
      group by round_id, food
    ) b on b.round_id = r.id
    where r.phase = 'completed' or r.winning_food is not null
    group by r.id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'round_number', round_number, 'started_at', started_at,
    'winning_food', winning_food, 'bets', bets, 'winning_amount', winning_amount
  ) order by round_number desc), '[]'::jsonb)
  from (
    select * from user_rounds
    order by round_number desc
    limit greatest(1, least(coalesce(p_limit,20),100))
    offset greatest(coalesce(p_offset,0),0)
  ) page;
$$;
revoke all on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) from public, anon, authenticated;
grant execute on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) to service_role;
