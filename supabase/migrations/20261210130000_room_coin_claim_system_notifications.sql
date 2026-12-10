-- Persist owner Room Coins claim notifications in the main Message > Notifications section.
create table if not exists public.talkzy_user_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notification_type text not null default 'system',
  title text not null,
  body text not null,
  data jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists talkzy_user_notifications_user_created_idx
  on public.talkzy_user_notifications(user_id, created_at desc);

alter table public.talkzy_user_notifications enable row level security;

drop policy if exists "Users can read their own notifications" on public.talkzy_user_notifications;
create policy "Users can read their own notifications"
  on public.talkzy_user_notifications
  for select to authenticated
  using (user_id = auth.uid());

revoke all on public.talkzy_user_notifications from anon, authenticated;
grant select on public.talkzy_user_notifications to authenticated;
grant all on public.talkzy_user_notifications to service_role;

-- Enable live updates for both the room notification view and main Message section.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'talkzy_user_notifications'
     ) then
    alter publication supabase_realtime add table public.talkzy_user_notifications;
  end if;
end $$;

-- Keep wallet transfer and its notification in the same transaction. If either insert fails,
-- the entire claim rolls back, so the owner never receives coins without a notification.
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

  insert into public.talkzy_user_notifications
    (user_id,notification_type,title,body,data)
  values(
    p_user_id,
    'room_coins_received',
    'Room Coins Received',
    'You received ' || to_char(v_room_balance, 'FM999,999,999,999,999,990') || ' Gold Coins from your Room Coins balance.',
    jsonb_build_object('room_id',p_room_id,'amount',v_room_balance,'event','room_coin_claim')
  );

  return jsonb_build_object(
    'success',true,
    'reward_coins',v_room_balance,
    'balance',v_wallet_balance,
    'room_balance',0
  );
end $$;

revoke all on function public.talkzy_room_coin_claim(uuid,uuid) from public,anon,authenticated;
grant execute on function public.talkzy_room_coin_claim(uuid,uuid) to service_role;
