-- Keep user-owned Diamond balances read-only through the client API.
-- Credits are performed only by the trusted gift transaction trigger.
alter table public.talkzy_diamond_wallets enable row level security;

revoke all on table public.talkzy_diamond_wallets from anon, authenticated;
grant select on table public.talkzy_diamond_wallets to authenticated;

-- These SECURITY DEFINER routines are trigger handlers, not callable RPC endpoints.
-- PostgreSQL does not require callers to hold EXECUTE on a trigger function.
revoke execute on function public.talkzy_create_diamond_wallet_for_profile()
  from public, anon, authenticated;
revoke execute on function public.talkzy_credit_gift_recipient_diamonds()
  from public, anon, authenticated;
