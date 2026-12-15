-- Separate user-selected profile DP and profile/home header background.
-- Account level is distinct from Game Level and Room Level.
alter table public.talkzy_profiles
  add column if not exists background_url text,
  add column if not exists account_level integer not null default 1;

alter table public.talkzy_profiles
  drop constraint if exists talkzy_profiles_account_level_check;
alter table public.talkzy_profiles
  add constraint talkzy_profiles_account_level_check
  check (account_level >= 1);
