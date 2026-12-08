-- Room Coins and weekly Room Support foundations.
-- Reward rates and caps are sourced from the user's reference recording.
create table if not exists public.talkzy_room_coin_rules (
  trophy_min bigint primary key,
  medal_key text not null,
  reward_ratio numeric(5,4) not null check (reward_ratio >= 0 and reward_ratio <= 1),
  weekly_limit bigint not null check (weekly_limit >= 0)
);
insert into public.talkzy_room_coin_rules(trophy_min,medal_key,reward_ratio,weekly_limit) values
 (0,'base',0.05,3000000),
 (10000000,'medal_10m',0.06,4000000),
 (30000000,'medal_30m',0.07,5000000),
 (100000000,'medal_100m',0.08,5000000),
 (300000000,'medal_300m',0.09,6000000),
 (600000000,'medal_600m',0.10,6000000),
 (1000000000,'medal_1000m',0.11,7000000),
 (5000000000,'medal_5000m',0.11,15000000),
 (10000000000,'medal_10000m',0.11,30000000)
on conflict(trophy_min) do update set medal_key=excluded.medal_key,reward_ratio=excluded.reward_ratio,weekly_limit=excluded.weekly_limit;

create table if not exists public.talkzy_room_coin_weekly (
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  week_start date not null,
  room_trophy bigint not null default 0 check(room_trophy >= 0),
  reward_coins bigint not null default 0 check(reward_coins >= 0),
  paid_coins bigint not null default 0 check(paid_coins >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(room_id,week_start)
);
create table if not exists public.talkzy_room_coin_ledger (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  week_start date not null,
  owner_id uuid not null references auth.users(id),
  trophy_basis bigint not null,
  reward_ratio numeric(5,4) not null,
  reward_coins bigint not null check(reward_coins >= 0),
  claimed_at timestamptz not null default now(),
  unique(room_id,week_start)
);

create table if not exists public.talkzy_room_support_candidates (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  candidate_role text not null check(candidate_role in ('owner','admin')),
  registered_at timestamptz not null default now(),
  active boolean not null default true,
  unique(room_id,user_id)
);
create unique index if not exists talkzy_room_support_one_active_room_per_user
 on public.talkzy_room_support_candidates(user_id) where active;
create index if not exists talkzy_room_support_room_order_idx
 on public.talkzy_room_support_candidates(room_id,registered_at);

create table if not exists public.talkzy_room_support_weeks (
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  week_start date not null,
  trophy_total bigint not null default 0 check(trophy_total >= 0),
  registered_at timestamptz,
  distributed_at timestamptz,
  primary key(room_id,week_start)
);
create table if not exists public.talkzy_room_support_payouts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  week_start date not null,
  user_id uuid not null references auth.users(id),
  payout_role text not null check(payout_role in ('owner','admin')),
  amount bigint not null check(amount > 0),
  created_at timestamptz not null default now(),
  unique(room_id,week_start,user_id,payout_role)
);

create table if not exists public.talkzy_room_support_reward_rules (
  trophy_min bigint primary key,
  owner_reward bigint not null,
  admin_total bigint not null,
  suggested_admin_min integer not null,
  suggested_admin_max integer not null,
  admin_reward_low bigint not null default 0,
  admin_reward_high bigint not null default 0,
  admin_low_quantity integer not null default 0,
  admin_high_quantity integer not null default 0
);
alter table public.talkzy_room_coin_rules enable row level security;
alter table public.talkzy_room_support_reward_rules enable row level security;
alter table public.talkzy_room_coin_weekly enable row level security;
alter table public.talkzy_room_coin_ledger enable row level security;
alter table public.talkzy_room_support_candidates enable row level security;
alter table public.talkzy_room_support_weeks enable row level security;
alter table public.talkzy_room_support_payouts enable row level security;
revoke all on public.talkzy_room_coin_rules,public.talkzy_room_coin_weekly,public.talkzy_room_coin_ledger,
 public.talkzy_room_support_candidates,public.talkzy_room_support_weeks,public.talkzy_room_support_payouts
 from public,anon,authenticated;
drop policy if exists room_coin_rules_read on public.talkzy_room_coin_rules;
create policy room_coin_rules_read on public.talkzy_room_coin_rules for select to authenticated using (true);
drop policy if exists room_support_reward_rules_read on public.talkzy_room_support_reward_rules;
create policy room_support_reward_rules_read on public.talkzy_room_support_reward_rules for select to authenticated using (true);
grant select on public.talkzy_room_coin_rules to authenticated;
grant all on public.talkzy_room_coin_rules,public.talkzy_room_coin_weekly,public.talkzy_room_coin_ledger,
 public.talkzy_room_support_candidates,public.talkzy_room_support_weeks,public.talkzy_room_support_payouts
 to service_role;

-- Reward bracket values from the supplied reference, stored centrally for the
-- scheduled distribution job and the app's reward-table display.
create table if not exists public.talkzy_room_support_reward_rules (
  trophy_min bigint primary key,
  owner_reward bigint not null,
  admin_total bigint not null,
  suggested_admin_min integer not null,
  suggested_admin_max integer not null,
  admin_reward_low bigint not null default 0,
  admin_reward_high bigint not null default 0,
  admin_low_quantity integer not null default 0,
  admin_high_quantity integer not null default 0
);
insert into public.talkzy_room_support_reward_rules(trophy_min,owner_reward,admin_total,suggested_admin_min,suggested_admin_max,admin_reward_low,admin_reward_high,admin_low_quantity,admin_high_quantity) values
 (200000,7000,16000,2,4,4000,8000,4,2),
 (1000000,40000,80000,2,4,20000,40000,4,2),
 (4000000,200000,240000,3,6,40000,80000,6,3),
 (10000000,500000,640000,4,8,80000,160000,8,4),
 (30000000,1500000,1800000,6,12,150000,300000,12,6),
 (60000000,1800000,3000000,6,15,200000,500000,15,6),
 (100000000,2000000,6000000,10,20,300000,600000,20,10),
 (200000000,4000000,7000000,10,20,350000,700000,20,10),
 (400000000,6000000,10000000,10,20,500000,1000000,20,10),
 (600000000,7500000,15000000,10,20,750000,1500000,20,10),
 (1000000000,10000000,20000000,10,20,1000000,2000000,20,10)
on conflict(trophy_min) do update set owner_reward=excluded.owner_reward,admin_total=excluded.admin_total,
 suggested_admin_min=excluded.suggested_admin_min,suggested_admin_max=excluded.suggested_admin_max,
 admin_reward_low=excluded.admin_reward_low,admin_reward_high=excluded.admin_reward_high,
 admin_low_quantity=excluded.admin_low_quantity,admin_high_quantity=excluded.admin_high_quantity;
grant select on public.talkzy_room_support_reward_rules to authenticated;


-- Atomically pay the room owner's weekly Room Coins. The weekly cap applies to
-- the full trophy-based reward, and a room can claim only once per week.
create or replace function public.talkzy_room_coin_claim(p_room_id uuid,p_user_id uuid)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  v_room public.talkzy_rooms;
  v_now timestamptz:=now();
  v_week_start date;
  v_trophy bigint;
  v_ratio numeric(5,4);
  v_limit bigint;
  v_reward bigint;
  v_balance bigint;
  v_ledger public.talkzy_room_coin_ledger;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  select * into v_room from public.talkzy_rooms where id=p_room_id and status='active' for update;
  if not found or v_room.owner_id<>p_user_id then raise exception 'ONLY_ROOM_OWNER_CAN_CLAIM'; end if;
  v_week_start:=date_trunc('week',((v_now at time zone 'Etc/GMT-3')))::date;
  select coalesce(sum(total_coins),0) into v_trophy from public.talkzy_room_gift_transactions
    where room_id=p_room_id and created_at >= (v_week_start::timestamp at time zone 'Etc/GMT-3')
      and created_at < ((v_week_start+7)::timestamp at time zone 'Etc/GMT-3');
  select reward_ratio,weekly_limit into v_ratio,v_limit from public.talkzy_room_coin_rules
    where trophy_min<=v_trophy order by trophy_min desc limit 1;
  if v_ratio is null then v_ratio:=0.05; v_limit:=3000000; end if;
  v_reward:=least(floor(v_trophy*v_ratio)::bigint,v_limit);
  if v_reward<=0 then raise exception 'NO_ROOM_REWARD_AVAILABLE'; end if;
  if exists(select 1 from public.talkzy_room_coin_ledger where room_id=p_room_id and week_start=v_week_start) then
    raise exception 'ROOM_REWARD_ALREADY_CLAIMED';
  end if;
  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  update public.talkzy_wallets set balance=balance+v_reward,updated_at=now()
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_room_coin_ledger(room_id,week_start,owner_id,trophy_basis,reward_ratio,reward_coins)
    values(p_room_id,v_week_start,p_user_id,v_trophy,v_ratio,v_reward) returning * into v_ledger;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,v_reward,v_balance,'room_weekly_reward',v_ledger.id,'Weekly Room Coins reward');
  return jsonb_build_object('success',true,'reward_coins',v_reward,'balance',v_balance,'room_trophy',v_trophy,'reward_ratio',v_ratio);
end $$;
revoke all on function public.talkzy_room_coin_claim(uuid,uuid) from public,anon,authenticated;
grant execute on function public.talkzy_room_coin_claim(uuid,uuid) to service_role;

-- Weekly support distribution: Monday 00:00 in GMT+3 (Sunday 21:00 UTC).
create or replace function public.talkzy_room_support_distribute()
returns integer language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  v_this_week date:=date_trunc('week',(now() at time zone 'Etc/GMT-3'))::date;
  v_week date:=v_this_week-7;
  r record;
  c record;
  v_trophy bigint;
  v_rule public.talkzy_room_support_reward_rules;
  v_admin_count integer;
  v_admin_reward bigint;
  v_owner_balance bigint;
  v_admin_balance bigint;
  v_owner_id uuid;
  v_paid integer:=0;
begin
  for r in select distinct room_id from public.talkzy_room_support_candidates where active=true loop
    select coalesce(sum(total_coins),0) into v_trophy from public.talkzy_room_gift_transactions
      where room_id=r.room_id and created_at >= (v_week::timestamp at time zone 'Etc/GMT-3')
        and created_at < ((v_week+7)::timestamp at time zone 'Etc/GMT-3');
    insert into public.talkzy_room_support_weeks(room_id,week_start,trophy_total)
      values(r.room_id,v_week,v_trophy) on conflict(room_id,week_start) do update set trophy_total=excluded.trophy_total;
    if v_trophy<200000 then continue; end if;
    select * into v_rule from public.talkzy_room_support_reward_rules where trophy_min<=v_trophy order by trophy_min desc limit 1;
    if not found then continue; end if;
    if exists(select 1 from public.talkzy_room_support_weeks where room_id=r.room_id and week_start=v_week and distributed_at is not null) then continue; end if;
    select count(*) into v_admin_count from public.talkzy_room_support_candidates where room_id=r.room_id and active=true and candidate_role='admin';
    select owner_id into v_owner_id from public.talkzy_rooms where id=r.room_id and status='active';
    if v_owner_id is not null then
      insert into public.talkzy_wallets(user_id,balance) values(v_owner_id,0) on conflict(user_id) do nothing;
      update public.talkzy_wallets set balance=balance+v_rule.owner_reward,updated_at=now() where user_id=v_owner_id returning balance into v_owner_balance;
      insert into public.talkzy_room_support_payouts(room_id,week_start,user_id,payout_role,amount)
        values(r.room_id,v_week,v_owner_id,'owner',v_rule.owner_reward) on conflict do nothing;
      insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
        values(v_owner_id,v_rule.owner_reward,v_owner_balance,'room_support_owner_reward',null,'Weekly Room Support owner reward');
      v_paid:=v_paid+1;
    end if;
    if v_admin_count>0 then
      if v_admin_count<v_rule.suggested_admin_min then
        v_admin_reward:=floor(v_rule.admin_total::numeric/v_rule.suggested_admin_min)::bigint;
      else
        v_admin_reward:=floor(v_rule.admin_total::numeric/v_admin_count)::bigint;
      end if;
      for c in select user_id from public.talkzy_room_support_candidates where room_id=r.room_id and active=true and candidate_role='admin' order by registered_at limit 20 loop
        insert into public.talkzy_wallets(user_id,balance) values(c.user_id,0) on conflict(user_id) do nothing;
        update public.talkzy_wallets set balance=balance+v_admin_reward,updated_at=now() where user_id=c.user_id returning balance into v_admin_balance;
        insert into public.talkzy_room_support_payouts(room_id,week_start,user_id,payout_role,amount)
          values(r.room_id,v_week,c.user_id,'admin',v_admin_reward) on conflict do nothing;
        insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
          values(c.user_id,v_admin_reward,v_admin_balance,'room_support_admin_reward',null,'Weekly Room Support admin reward');
        v_paid:=v_paid+1;
      end loop;
    end if;
    update public.talkzy_room_support_weeks set distributed_at=now() where room_id=r.room_id and week_start=v_week;
  end loop;
  return v_paid;
end $$;
revoke all on function public.talkzy_room_support_distribute() from public,anon,authenticated;
grant execute on function public.talkzy_room_support_distribute() to service_role;

do $schedule$
begin
  if exists(select 1 from pg_extension where extname='pg_cron') then
    perform cron.schedule('talkzy-room-support-weekly','0 21 * * 0',
      $$select public.talkzy_room_support_distribute();$$);
  end if;
exception when others then
  raise notice 'Could not schedule Room Support weekly job: %',sqlerrm;
end $schedule$;
