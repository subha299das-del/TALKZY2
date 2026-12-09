-- Trophy thresholds are multiplied by four; gift coins themselves remain 1:1 trophy points.
update public.talkzy_room_coin_rules
set trophy_min = trophy_min * 4;

create or replace function public.talkzy_room_coin_accrue_gift()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  v_week_start date;
  v_week_total bigint;
  v_ratio numeric(5,4);
  v_limit bigint;
  v_target bigint;
  v_previous bigint;
  v_delta bigint;
  v_balance bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  v_week_start := date_trunc('week', (new.created_at at time zone 'Etc/GMT-3'))::date;
  insert into public.talkzy_room_coin_accounts(room_id) values(new.room_id) on conflict(room_id) do nothing;
  perform 1 from public.talkzy_room_coin_accounts where room_id=new.room_id for update;
  select coalesce(sum(total_coins),0)::bigint into v_week_total
  from public.talkzy_room_gift_transactions
  where room_id=new.room_id
    and created_at >= (v_week_start::timestamp at time zone 'Etc/GMT-3')
    and created_at < ((v_week_start+7)::timestamp at time zone 'Etc/GMT-3');
  select reward_ratio, weekly_limit into v_ratio, v_limit
  from public.talkzy_room_coin_rules where trophy_min <= v_week_total
  order by trophy_min desc limit 1;
  if v_ratio is null then v_ratio:=0.05; v_limit:=3000000; end if;
  v_target := least(floor(v_week_total * v_ratio)::bigint, v_limit);
  insert into public.talkzy_room_coin_weekly(room_id,week_start,room_trophy,reward_coins,paid_coins)
  values(new.room_id,v_week_start,0,0,0) on conflict(room_id,week_start) do nothing;
  select reward_coins into v_previous
  from public.talkzy_room_coin_weekly
  where room_id=new.room_id and week_start=v_week_start for update;
  v_delta := greatest(0, v_target - coalesce(v_previous,0));
  update public.talkzy_room_coin_weekly
  set room_trophy=v_week_total,reward_coins=greatest(reward_coins,v_target)
  where room_id=new.room_id and week_start=v_week_start;
  if v_delta > 0 then
    update public.talkzy_room_coin_accounts
    set balance=balance+v_delta,lifetime_earned=lifetime_earned+v_delta,updated_at=now()
    where room_id=new.room_id returning balance into v_balance;
    insert into public.talkzy_room_coin_account_transactions
      (room_id,gift_transaction_id,actor_id,event_type,amount,balance_after,note)
    values(new.room_id,new.id,new.sender_id,'gift_accrual',v_delta,v_balance,
      'Room gift percentage accrual (1 gift coin = 1 trophy point)');
  end if;
  return new;
end $$;

-- Correct the current week's previously multiplied trophy/reward figures without
-- reversing amounts that have already been paid to a room owner.
with week_window as (
  select date_trunc('week', now() at time zone 'Etc/GMT-3')::date as week_start
), totals as (
  select w.room_id,w.week_start,coalesce(sum(g.total_coins),0)::bigint as room_trophy,
         w.reward_coins,w.paid_coins
  from public.talkzy_room_coin_weekly w
  cross join week_window x
  left join public.talkzy_room_gift_transactions g on g.room_id=w.room_id
    and g.created_at >= (x.week_start::timestamp at time zone 'Etc/GMT-3')
    and g.created_at < ((x.week_start+7)::timestamp at time zone 'Etc/GMT-3')
  where w.week_start=x.week_start
  group by w.room_id,w.week_start,w.reward_coins,w.paid_coins
), targets as (
  select t.*,least(floor(t.room_trophy*coalesce(rule.reward_ratio,0.05))::bigint,
                     coalesce(rule.weekly_limit,3000000)) as target_reward
  from totals t left join lateral (
    select reward_ratio,weekly_limit from public.talkzy_room_coin_rules
    where trophy_min<=t.room_trophy order by trophy_min desc limit 1
  ) rule on true
), adjustments as (
  select *,greatest(0,reward_coins-greatest(paid_coins,target_reward)) as excess
  from targets
), account_updates as (
  update public.talkzy_room_coin_accounts a
  set balance=a.balance-least(a.balance,d.excess),
      lifetime_earned=a.lifetime_earned-least(a.lifetime_earned,d.excess),
      updated_at=now()
  from adjustments d where a.room_id=d.room_id and d.excess>0
  returning a.room_id
)
update public.talkzy_room_coin_weekly w
set room_trophy=d.room_trophy,
    reward_coins=greatest(d.paid_coins,d.target_reward)
from adjustments d
where w.room_id=d.room_id and w.week_start=d.week_start;
