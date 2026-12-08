alter table public.talkzy_room_settings
  add column if not exists game_start_permissions jsonb not null
  default '{"29":"owner_admins_only","Ludo":"owner_admins_only","Carrom":"owner_admins_only","Playcards – Breez":"owner_admins_only","UNO":"owner_admins_only","Monster Crush":"owner_admins_only","Truth and Dare":"owner_admins_only","Snakes and Ladders":"owner_admins_only","Jackaroo":"owner_admins_only","Brainstorm":"owner_admins_only"}'::jsonb;
