-- Wallet history: bounded coin/diamond history views and unbounded lifetime recharge records.
-- Financial source ledgers are retained; the mobile history screens query only the newest 7,000 entries.

create table if not exists public.talkzy_diamond_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null,
  balance_after bigint not null,
  event_type text not null default 'diamond_balance_change',
  note text,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_diamond_ledger_user_created_idx
  on public.talkzy_diamond_ledger(user_id, created_at desc, id desc);
alter table public.talkzy_diamond_ledger enable row level security;
drop policy if exists "diamond owner can read own ledger" on public.talkzy_diamond_ledger;
create policy "diamond owner can read own ledger"
  on public.talkzy_diamond_ledger for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.talkzy_diamond_ledger to authenticated;
revoke insert, update, delete on public.talkzy_diamond_ledger from anon, authenticated;

create or replace function public.talkzy_record_diamond_wallet_change()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_delta bigint;
begin
  if tg_op = 'INSERT' then
    v_delta := coalesce(new.balance, 0);
    if v_delta <> 0 then
      insert into public.talkzy_diamond_ledger(user_id, amount, balance_after, event_type, note)
      values(new.user_id, v_delta, new.balance, 'diamond_wallet_created', 'Initial diamond balance');
    end if;
    return new;
  end if;
  v_delta := coalesce(new.balance, 0) - coalesce(old.balance, 0);
  if v_delta <> 0 then
    insert into public.talkzy_diamond_ledger(user_id, amount, balance_after, event_type, note)
    values(new.user_id, v_delta, new.balance, 'diamond_balance_change', 'Diamond balance changed');
  end if;
  return new;
end;
$$;
revoke all on function public.talkzy_record_diamond_wallet_change() from public, anon, authenticated;
drop trigger if exists talkzy_diamond_wallet_history on public.talkzy_diamond_wallets;
create trigger talkzy_diamond_wallet_history
after insert or update of balance on public.talkzy_diamond_wallets
for each row execute function public.talkzy_record_diamond_wallet_change();

-- Recharge rows are written only by the trusted payment/recharge backend.
-- There is intentionally no client-side insert/update policy.
create table if not exists public.talkzy_recharge_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  coins bigint not null check (coins > 0),
  amount_paid numeric(14,2) not null check (amount_paid >= 0),
  currency text not null default 'INR',
  payment_provider text,
  provider_order_id text,
  provider_payment_id text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create index if not exists talkzy_recharge_history_user_created_idx
  on public.talkzy_recharge_history(user_id, created_at desc, id desc);
create unique index if not exists talkzy_recharge_history_provider_payment_uidx
  on public.talkzy_recharge_history(payment_provider, provider_payment_id)
  where provider_payment_id is not null;
alter table public.talkzy_recharge_history enable row level security;
drop policy if exists "users can read own recharge history" on public.talkzy_recharge_history;
create policy "users can read own recharge history"
  on public.talkzy_recharge_history for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.talkzy_recharge_history to authenticated;
revoke insert, update, delete on public.talkzy_recharge_history from anon, authenticated;
