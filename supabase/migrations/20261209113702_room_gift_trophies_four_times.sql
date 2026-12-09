-- Weekly Room Coins thresholds are 4x; gift coin conversion remains 1:1.
update public.talkzy_room_coin_rules
set trophy_min = case medal_key
  when 'base' then 0
  when 'medal_10m' then 40000000
  when 'medal_30m' then 120000000
  when 'medal_100m' then 400000000
  when 'medal_300m' then 1200000000
  when 'medal_600m' then 2400000000
  when 'medal_1000m' then 4000000000
  when 'medal_5000m' then 20000000000
  when 'medal_10000m' then 40000000000
  else trophy_min end;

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
  select coalesce(sum(total_coins),0) into v_week_total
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
      'Room gift percentage accrual (1 gift coin = 1 room trophy point)');
  end if;
  return new;
end $$;

with week_window as (
  select date_trunc('week', now() at time zone 'Etc/GMT-3')::date as week_start
), totals as (
  select r.id as room_id,w.week_start,
         coalesce(sum(g.total_coins),0)::bigint as room_trophy,
         coalesce(max(cw.reward_coins),0)::bigint as previous_reward,
         coalesce(max(cw.paid_coins),0)::bigint as paid_coins
  from public.talkzy_rooms r cross join week_window w
  left join public.talkzy_room_gift_transactions g on g.room_id=r.id
   and g.created_at >= (w.week_start::timestamp at time zone 'Etc/GMT-3')
   and g.created_at < ((w.week_start+7)::timestamp at time zone 'Etc/GMT-3')
  left join public.talkzy_room_coin_weekly cw on cw.room_id=r.id and cw.week_start=w.week_start
  group by r.id,w.week_start
), targets as (
  select t.*,least(floor(t.room_trophy*coalesce(rule.reward_ratio,0.05))::bigint,
                     coalesce(rule.weekly_limit,3000000)) as target_reward
  from totals t left join lateral (
    select reward_ratio,weekly_limit from public.talkzy_room_coin_rules
    where trophy_min<=t.room_trophy order by trophy_min desc limit 1
  ) rule on true
)
insert into public.talkzy_room_coin_weekly(room_id,week_start,room_trophy,reward_coins,paid_coins)
select room_id,week_start,room_trophy,greatest(previous_reward,target_reward),paid_coins
from targets
on conflict(room_id,week_start) do update
set room_trophy=excluded.room_trophy,
    reward_coins=greatest(public.talkzy_room_coin_weekly.paid_coins,excluded.reward_coins);
