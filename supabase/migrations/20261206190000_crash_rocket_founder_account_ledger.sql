-- Crash Rocket: separate Founder Account with atomic, idempotent user transfers.
-- The account is a singleton and is intentionally separate from platform funds.
create table if not exists public.talkzy_founder_wallet (
  account_key text primary key check (account_key = 'founder'),
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

insert into public.talkzy_founder_wallet(account_key, balance)
values ('founder', 0)
on conflict (account_key) do nothing;

create table if not exists public.talkzy_founder_coin_ledger (
  id uuid primary key default gen_random_uuid(),
  amount bigint not null check (amount <> 0),
  balance_after bigint not null check (balance_after >= 0),
  event_type text not null check (event_type in ('crash_rocket_bet_credit','crash_rocket_cashout_debit')),
  reference_id uuid,
  request_key text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_founder_coin_ledger_created_idx
  on public.talkzy_founder_coin_ledger(created_at desc);

create table if not exists public.talkzy_crash_rocket_transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  direction text not null check (direction in ('bet_to_founder','cashout_from_founder')),
  amount bigint not null check (amount > 0),
  request_key text not null unique,
  user_balance_after bigint not null check (user_balance_after >= 0),
  founder_balance_after bigint not null check (founder_balance_after >= 0),
  created_at timestamptz not null default now()
);
create index if not exists talkzy_crash_rocket_transfers_user_created_idx
  on public.talkzy_crash_rocket_transfers(user_id, created_at desc);

alter table public.talkzy_founder_wallet enable row level security;
alter table public.talkzy_founder_coin_ledger enable row level security;
alter table public.talkzy_crash_rocket_transfers enable row level security;
revoke all on public.talkzy_founder_wallet from public, anon, authenticated;
revoke all on public.talkzy_founder_coin_ledger from public, anon, authenticated;
revoke all on public.talkzy_crash_rocket_transfers from public, anon, authenticated;
grant all on public.talkzy_founder_wallet to service_role;
grant all on public.talkzy_founder_coin_ledger to service_role;
grant all on public.talkzy_crash_rocket_transfers to service_role;

create or replace function public.talkzy_crash_rocket_transfer(
  p_user_id uuid,
  p_direction text,
  p_amount bigint,
  p_request_key text
) returns jsonb
language plpgsql
set search_path=''
as $$
declare
  v_existing public.talkzy_crash_rocket_transfers;
  v_user_balance bigint;
  v_founder_balance bigint;
  v_transfer public.talkzy_crash_rocket_transfers;
  v_now timestamptz := clock_timestamp();
  v_event text;
  v_user_delta bigint;
  v_founder_delta bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  if p_direction not in ('bet_to_founder','cashout_from_founder') then
    raise exception 'INVALID_TRANSFER_DIRECTION';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000000 then
    raise exception 'INVALID_TRANSFER_AMOUNT';
  end if;
  if p_request_key is null or length(p_request_key) < 12 or length(p_request_key) > 120 then
    raise exception 'INVALID_REQUEST_KEY';
  end if;

  -- A single lock order serializes all transfers and prevents deadlocks.
  select balance into v_founder_balance
    from public.talkzy_founder_wallet
    where account_key='founder' for update;

  select * into v_existing
    from public.talkzy_crash_rocket_transfers
    where request_key=p_request_key;
  if found then
    if v_existing.user_id <> p_user_id
       or v_existing.direction <> p_direction
       or v_existing.amount <> p_amount then
      raise exception 'IDEMPOTENCY_KEY_REUSED';
    end if;
    return jsonb_build_object(
      'accepted',true,'duplicate',true,'transfer_id',v_existing.id,
      'direction',v_existing.direction,'amount',v_existing.amount,
      'user_balance',v_existing.user_balance_after,
      'founder_balance',v_existing.founder_balance_after
    );
  end if;

  insert into public.talkzy_wallets(user_id,balance)
    values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_user_balance
    from public.talkzy_wallets where user_id=p_user_id for update;

  if p_direction='bet_to_founder' then
    if v_user_balance < p_amount then raise exception 'INSUFFICIENT_COINS'; end if;
    v_user_delta := -p_amount;
    v_founder_delta := p_amount;
    v_event := 'crash_rocket_bet_credit';
  else
    if v_founder_balance < p_amount then raise exception 'FOUNDER_INSUFFICIENT_FUNDS'; end if;
    v_user_delta := p_amount;
    v_founder_delta := -p_amount;
    v_event := 'crash_rocket_cashout_debit';
  end if;

  update public.talkzy_wallets
    set balance=balance+v_user_delta, updated_at=v_now
    where user_id=p_user_id returning balance into v_user_balance;
  update public.talkzy_founder_wallet
    set balance=balance+v_founder_delta, updated_at=v_now
    where account_key='founder' returning balance into v_founder_balance;

  insert into public.talkzy_crash_rocket_transfers(
    user_id,direction,amount,request_key,user_balance_after,founder_balance_after
  ) values (
    p_user_id,p_direction,p_amount,p_request_key,v_user_balance,v_founder_balance
  ) returning * into v_transfer;

  insert into public.talkzy_coin_ledger(
    user_id,amount,balance_after,event_type,reference_id,note
  ) values (
    p_user_id,v_user_delta,v_user_balance,
    case when p_direction='bet_to_founder' then 'crash_rocket_bet' else 'crash_rocket_cashout' end,
    v_transfer.id,
    case when p_direction='bet_to_founder'
      then 'Crash Rocket bet transferred to Founder Account'
      else 'Crash Rocket cashout transferred from Founder Account' end
  );

  insert into public.talkzy_founder_coin_ledger(
    user_id,amount,balance_after,event_type,reference_id,request_key,note
  ) values (
    p_user_id,v_founder_delta,v_founder_balance,v_event,v_transfer.id,p_request_key,
    case when p_direction='bet_to_founder'
      then 'User Crash Rocket bet received'
      else 'User Crash Rocket cashout paid' end
  );

  return jsonb_build_object(
    'accepted',true,'duplicate',false,'transfer_id',v_transfer.id,
    'direction',p_direction,'amount',p_amount,
    'user_balance',v_user_balance,'founder_balance',v_founder_balance
  );
end $$;

revoke all on function public.talkzy_crash_rocket_transfer(uuid,text,bigint,text)
  from public, anon, authenticated;
grant execute on function public.talkzy_crash_rocket_transfer(uuid,text,bigint,text)
  to service_role;
