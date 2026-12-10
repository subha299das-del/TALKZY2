-- Broadcast exceptionally large Greedy game wins to every signed-in TALKZY user.
-- A win must be strictly greater than 40,000,000 coins.
create table if not exists public.talkzy_greedy_win_announcements (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('coin_ledger','crash_rocket_cashout')),
  source_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  winner_name text not null,
  winner_avatar_url text,
  game_key text not null,
  game_name text not null,
  game_symbol text not null,
  win_amount bigint not null check (win_amount > 40000000),
  created_at timestamptz not null default now(),
  unique(source_type,source_id)
);

alter table public.talkzy_greedy_win_announcements enable row level security;
drop policy if exists "Authenticated users can view Greedy win announcements" on public.talkzy_greedy_win_announcements;
create policy "Authenticated users can view Greedy win announcements"
  on public.talkzy_greedy_win_announcements
  for select to authenticated using (true);
revoke all on public.talkzy_greedy_win_announcements from public,anon,authenticated;
grant select on public.talkzy_greedy_win_announcements to authenticated;

create or replace function public.talkzy_greedy_announce_coin_ledger_win()
returns trigger
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  v_game_key text;
  v_game_name text;
  v_symbol text;
  v_profile public.talkzy_profiles;
begin
  if new.amount <= 40000000 then return new; end if;

  case new.event_type
    when 'fruit_crown_win' then v_game_key:='royal_fruit_crown'; v_game_name:='Royal Fruit Crown'; v_symbol:='🍉';
    when 'lucky_elephant_win' then v_game_key:='lucky_elephant'; v_game_name:='Lucky Elephant'; v_symbol:='🐘';
    when 'jungle_kingdom_win' then v_game_key:='jungle_kingdom'; v_game_name:='Jungle Kingdom'; v_symbol:='🦁';
    when 'divine_jackpot_win' then v_game_key:='divine_jackpot'; v_game_name:='Divine Jackpot'; v_symbol:='💎';
    when 'ruby_jackpot_win' then v_game_key:='ruby_jackpot'; v_game_name:='Ruby Jackpot'; v_symbol:='🔴';
    when 'royal_77_win' then v_game_key:='royal_77'; v_game_name:='Royal 77'; v_symbol:='7️⃣';
    when 'billionaire9_win' then v_game_key:='billionaire9'; v_game_name:='Billionaire 9'; v_symbol:='🎰';
    when 'lucky777_win' then v_game_key:='lucky777'; v_game_name:='Lucky 777'; v_symbol:='🎰';
    when 'three_patti_win' then v_game_key:='three_patti'; v_game_name:='3 Patti'; v_symbol:='🃏';
    else return new;
  end case;

  select * into v_profile from public.talkzy_profiles where id=new.user_id;
  insert into public.talkzy_greedy_win_announcements(
    source_type,source_id,user_id,winner_name,winner_avatar_url,
    game_key,game_name,game_symbol,win_amount
  ) values (
    'coin_ledger',new.id,new.user_id,
    coalesce(v_profile.display_name,'TALKZY User'),v_profile.avatar_url,
    v_game_key,v_game_name,v_symbol,new.amount
  ) on conflict(source_type,source_id) do nothing;

  return new;
end;
$$;

revoke all on function public.talkzy_greedy_announce_coin_ledger_win() from public,anon,authenticated;
drop trigger if exists talkzy_greedy_announce_coin_ledger_win on public.talkzy_coin_ledger;
create trigger talkzy_greedy_announce_coin_ledger_win
  after insert on public.talkzy_coin_ledger
  for each row execute function public.talkzy_greedy_announce_coin_ledger_win();

create or replace function public.talkzy_greedy_announce_crash_rocket_win()
returns trigger
language plpgsql
security definer
set search_path=public,pg_temp
as $$
declare
  v_profile public.talkzy_profiles;
begin
  if new.payout_amount <= 40000000 then return new; end if;
  select * into v_profile from public.talkzy_profiles where id=new.user_id;
  insert into public.talkzy_greedy_win_announcements(
    source_type,source_id,user_id,winner_name,winner_avatar_url,
    game_key,game_name,game_symbol,win_amount
  ) values (
    'crash_rocket_cashout',new.id,new.user_id,
    coalesce(v_profile.display_name,'TALKZY User'),v_profile.avatar_url,
    'crash_rocket','Crash Rocket','🚀',new.payout_amount
  ) on conflict(source_type,source_id) do nothing;
  return new;
end;
$$;

revoke all on function public.talkzy_greedy_announce_crash_rocket_win() from public,anon,authenticated;
drop trigger if exists talkzy_greedy_announce_crash_rocket_win on public.talkzy_crash_rocket_cashouts;
create trigger talkzy_greedy_announce_crash_rocket_win
  after insert on public.talkzy_crash_rocket_cashouts
  for each row execute function public.talkzy_greedy_announce_crash_rocket_win();

create index if not exists talkzy_greedy_win_announcements_created_idx
  on public.talkzy_greedy_win_announcements(created_at desc);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime' and schemaname='public'
      and tablename='talkzy_greedy_win_announcements'
  ) then
    alter publication supabase_realtime add table public.talkzy_greedy_win_announcements;
  end if;
end $$;
