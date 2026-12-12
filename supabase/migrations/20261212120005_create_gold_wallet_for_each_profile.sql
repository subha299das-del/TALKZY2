-- Create a separate Gold Coin wallet for every new Talkzy profile.
-- Existing balances are preserved; only missing wallet rows are backfilled.
create or replace function public.talkzy_create_gold_wallet_for_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.talkzy_wallets(user_id,balance)
  values(new.id,0)
  on conflict(user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.talkzy_create_gold_wallet_for_profile()
  from public, anon, authenticated;

drop trigger if exists talkzy_profiles_create_gold_wallet on public.talkzy_profiles;
create trigger talkzy_profiles_create_gold_wallet
after insert on public.talkzy_profiles
for each row execute function public.talkzy_create_gold_wallet_for_profile();

insert into public.talkzy_wallets(user_id,balance)
select p.id,0
from public.talkzy_profiles p
on conflict(user_id) do nothing;
