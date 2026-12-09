-- Separate room-owned coin accounts. Gift percentages follow the existing weekly
-- Room Coins tier table and its weekly caps; claims transfer the live account balance.
create table if not exists public.talkzy_room_coin_accounts (
  room_id uuid primary key references public.talkzy_rooms(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  lifetime_earned bigint not null default 0 check (lifetime_earned >= 0),
  lifetime_claimed bigint not null default 0 check (lifetime_claimed >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.talkzy_room_coin_account_transactions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  gift_transaction_id uuid unique references public.talkzy_room_gift_transactions(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete set null,
  event_type text not null check (event_type in ('gift_accrual','owner_claim')),
  amount bigint not null check (amount <> 0),
  balance_after bigint not null check (balance_after >= 0),
  note text,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_room_coin_account_transactions_room_created_idx
  on public.talkzy_room_coin_account_transactions(room_id, created_at desc);

alter table public.talkzy_room_coin_accounts enable row level security;
alter table public.talkzy_room_coin_account_transactions enable row level security;
revoke all on public.talkzy_room_coin_accounts, public.talkzy_room_coin_account_transactions from public, anon, authenticated;
grant all on public.talkzy_room_coin_accounts, public.talkzy_room_coin_account_transactions to service_role;

-- Every room receives its own account, including rooms created after this migration.
create or replace function public.talkzy_room_coin_account_init()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
begin
  insert into public.talkzy_room_coin_accounts(room_id) values(new.id)
  on conflict(room_id) do nothing;
  return new;
end $$;
revoke all on function public.talkzy_room_coin_account_init() from public, anon, authenticated;
drop trigger if exists talkzy_room_coin_account_init on public.talkzy_rooms;
create trigger talkzy_room_coin_account_init
after insert on public.talkzy_rooms
for each row execute function public.talkzy_room_coin_account_init();

insert into public.talkzy_room_coin_accounts(room_id)
select id from public.talkzy_rooms
on conflict(room_id) do nothing;

-- Preserve the current week's already-paid legacy amount as the accrual baseline.
-- Any still-unclaimed portion is picked up by the next gift's account accrual.
with w as (
  select date_trunc('week', now() at time zone 'Etc/GMT-3')::date as week_start
), totals as (
  select r.id as room_id, w.week_start,
         coalesce(sum(g.total_coins),0)::bigint as room_trophy,
         coalesce(max(l.reward_coins),0)::bigint as already_claimed
  from public.talkzy_rooms r cross join w
  left join public.talkzy_room_gift_transactions g
    on g.room_id=r.id
   and g.created_at >= (w.week_start::timestamp at time zone 'Etc/GMT-3')
   and g.created_at < ((w.week_start+7)::timestamp at time zone 'Etc/GMT-3')
  left join public.talkzy_room_coin_ledger l
    on l.room_id=r.id and l.week_start=w.week_start
  group by r.id,w.week_start
)
insert into public.talkzy_room_coin_weekly(room_id,week_start,room_trophy,reward_coins,paid_coins)
select room_id,week_start,room_trophy,already_claimed,already_claimed from totals
on conflict(room_id,week_start) do nothing;

-- Accrue the delta between the tier-based weekly reward target and what has
-- already been credited this week. This handles tier changes and weekly caps
-- without losing fractional coin amounts or crediting a gift twice.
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

  insert into public.talkzy_room_coin_accounts(room_id)
  values(new.room_id) on conflict(room_id) do nothing;

  -- Serialize gifts for this room so concurrent gifts cannot over-credit it.
  perform 1 from public.talkzy_room_coin_accounts
    where room_id=new.room_id for update;

  select coalesce(sum(total_coins),0) into v_week_total
  from public.talkzy_room_gift_transactions
  where room_id=new.room_id
    and created_at >= (v_week_start::timestamp at time zone 'Etc/GMT-3')
    and created_at < ((v_week_start+7)::timestamp at time zone 'Etc/GMT-3');

  select reward_ratio, weekly_limit into v_ratio, v_limit
  from public.talkzy_room_coin_rules
  where trophy_min <= v_week_total
  order by trophy_min desc limit 1;
  if v_ratio is null then v_ratio:=0.05; v_limit:=3000000; end if;

  v_target := least(floor(v_week_total * v_ratio)::bigint, v_limit);

  insert into public.talkzy_room_coin_weekly(room_id,week_start,room_trophy,reward_coins,paid_coins)
  values(new.room_id,v_week_start,0,0,0)
  on conflict(room_id,week_start) do nothing;

  select reward_coins into v_previous
  from public.talkzy_room_coin_weekly
  where room_id=new.room_id and week_start=v_week_start
  for update;

  v_delta := greatest(0, v_target - coalesce(v_previous,0));

  update public.talkzy_room_coin_weekly
  set room_trophy=v_week_total,
      reward_coins=greatest(reward_coins,v_target)
  where room_id=new.room_id and week_start=v_week_start;

  if v_delta > 0 then
    update public.talkzy_room_coin_accounts
    set balance=balance+v_delta,
        lifetime_earned=lifetime_earned+v_delta,
        updated_at=now()
    where room_id=new.room_id
    returning balance into v_balance;

    insert into public.talkzy_room_coin_account_transactions
      (room_id,gift_transaction_id,actor_id,event_type,amount,balance_after,note)
    values
      (new.room_id,new.id,new.sender_id,'gift_accrual',v_delta,v_balance,
       'Room gift percentage accrual');
  end if;

  return new;
end $$;
revoke all on function public.talkzy_room_coin_accrue_gift() from public, anon, authenticated;
drop trigger if exists talkzy_room_coin_gift_accrual on public.talkzy_room_gift_transactions;
create trigger talkzy_room_coin_gift_accrual
after insert on public.talkzy_room_gift_transactions
for each row execute function public.talkzy_room_coin_accrue_gift();

-- Owner GET transfers the entire available room-account balance atomically.
create or replace function public.talkzy_room_coin_claim(p_room_id uuid,p_user_id uuid)
returns jsonb language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  v_room public.talkzy_rooms;
  v_room_balance bigint;
  v_wallet_balance bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;

  select * into v_room
  from public.talkzy_rooms
  where id=p_room_id and status='active'
  for update;
  if not found or v_room.owner_id<>p_user_id then
    raise exception 'ONLY_ROOM_OWNER_CAN_CLAIM';
  end if;

  insert into public.talkzy_room_coin_accounts(room_id)
  values(p_room_id) on conflict(room_id) do nothing;

  select balance into v_room_balance
  from public.talkzy_room_coin_accounts
  where room_id=p_room_id
  for update;

  if coalesce(v_room_balance,0)<=0 then
    raise exception 'NO_ROOM_REWARD_AVAILABLE';
  end if;

  insert into public.talkzy_wallets(user_id,balance)
  values(p_user_id,0) on conflict(user_id) do nothing;

  update public.talkzy_wallets
  set balance=balance+v_room_balance,updated_at=now()
  where user_id=p_user_id
  returning balance into v_wallet_balance;

  update public.talkzy_room_coin_accounts
  set balance=0,
      lifetime_claimed=lifetime_claimed+v_room_balance,
      updated_at=now()
  where room_id=p_room_id;

  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
  values(p_user_id,v_room_balance,v_wallet_balance,'room_coin_claim',null,
         'Room account balance transferred to owner');

  insert into public.talkzy_room_coin_account_transactions
    (room_id,actor_id,event_type,amount,balance_after,note)
  values(p_room_id,p_user_id,'owner_claim',-v_room_balance,0,
         'Owner collected Room Coins');

  return jsonb_build_object(
    'success',true,
    'reward_coins',v_room_balance,
    'balance',v_wallet_balance,
    'room_balance',0
  );
end $$;
revoke all on function public.talkzy_room_coin_claim(uuid,uuid) from public,anon,authenticated;
grant execute on function public.talkzy_room_coin_claim(uuid,uuid) to service_role;
