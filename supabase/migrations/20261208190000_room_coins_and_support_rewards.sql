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

alter table public.talkzy_room_coin_weekly enable row level security;
alter table public.talkzy_room_coin_ledger enable row level security;
alter table public.talkzy_room_support_candidates enable row level security;
alter table public.talkzy_room_support_weeks enable row level security;
alter table public.talkzy_room_support_payouts enable row level security;
revoke all on public.talkzy_room_coin_rules,public.talkzy_room_coin_weekly,public.talkzy_room_coin_ledger,
 public.talkzy_room_support_candidates,public.talkzy_room_support_weeks,public.talkzy_room_support_payouts
 from public,anon,authenticated;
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
  suggested_admin_max integer not null
);
insert into public.talkzy_room_support_reward_rules values
 (200000,7000,16000,2,4),
 (1000000,40000,80000,2,4),
 (4000000,200000,240000,3,6),
 (10000000,500000,640000,4,8),
 (30000000,1500000,1800000,6,12),
 (60000000,1800000,3000000,6,15),
 (100000000,2000000,6000000,10,20),
 (200000000,4000000,7000000,10,20),
 (400000000,6000000,10000000,10,20),
 (600000000,7500000,15000000,10,20),
 (1000000000,10000000,20000000,10,20)
on conflict(trophy_min) do update set owner_reward=excluded.owner_reward,admin_total=excluded.admin_total,
 suggested_admin_min=excluded.suggested_admin_min,suggested_admin_max=excluded.suggested_admin_max;
grant select on public.talkzy_room_support_reward_rules to authenticated;

