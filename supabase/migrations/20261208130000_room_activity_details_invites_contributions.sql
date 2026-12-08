-- Room activity details, owner-managed invitations and event-specific gifts.
create table if not exists public.talkzy_room_activity_invites (
  activity_id uuid not null references public.talkzy_room_activities(id) on delete cascade,
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  invited_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  primary key(activity_id,user_id)
);
create index if not exists talkzy_room_activity_invites_room_idx
  on public.talkzy_room_activity_invites(room_id,activity_id);

create table if not exists public.talkzy_room_activity_contributions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.talkzy_room_activities(id) on delete cascade,
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  gift_name text not null check (gift_name in ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box')),
  quantity integer not null check (quantity between 1 and 7777),
  unit_price bigint not null default 20 check (unit_price=20),
  total_coins bigint not null check (total_coins=quantity*unit_price),
  created_at timestamptz not null default now()
);
create index if not exists talkzy_room_activity_contributions_rank_idx
  on public.talkzy_room_activity_contributions(activity_id,sender_id);

alter table public.talkzy_room_activity_invites enable row level security;
alter table public.talkzy_room_activity_contributions enable row level security;
revoke all on public.talkzy_room_activity_invites from anon,authenticated;
revoke all on public.talkzy_room_activity_contributions from anon,authenticated;
grant all on public.talkzy_room_activity_invites to service_role;
grant all on public.talkzy_room_activity_contributions to service_role;

create or replace function public.talkzy_room_activity_gift_send(
  p_activity_id uuid,p_room_id uuid,p_user_id uuid,p_gift_name text,p_quantity integer
) returns jsonb
language plpgsql security definer set search_path=public,pg_temp
as $$
declare v_activity public.talkzy_room_activities; v_total bigint; v_balance bigint; v_id uuid;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_activity_id is null or p_room_id is null or p_user_id is null
    or p_gift_name not in ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box')
    or p_quantity is null or p_quantity<1 or p_quantity>7777 then raise exception 'INVALID_GIFT'; end if;
  select * into v_activity from public.talkzy_room_activities
    where id=p_activity_id and room_id=p_room_id and status='published' for update;
  if not found then raise exception 'ACTIVITY_UNAVAILABLE'; end if;
  if v_activity.starts_at is not null and v_activity.starts_at<=now() then raise exception 'ACTIVITY_STARTED'; end if;
  if not exists(select 1 from public.talkzy_rooms where id=p_room_id and status='active') then raise exception 'ROOM_UNAVAILABLE'; end if;
  v_total:=p_quantity::bigint*20;
  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
  if v_balance<v_total then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance=balance-v_total,updated_at=now()
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_room_activity_contributions(activity_id,room_id,sender_id,gift_name,quantity,unit_price,total_coins)
    values(p_activity_id,p_room_id,p_user_id,p_gift_name,p_quantity,20,v_total) returning id into v_id;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,-v_total,v_balance,'room_activity_gift_send',v_id,p_gift_name||' x'||p_quantity||' sent to room activity');
  return jsonb_build_object('contribution_id',v_id,'balance',v_balance,'total_coins',v_total);
end;
$$;
revoke all on function public.talkzy_room_activity_gift_send(uuid,uuid,uuid,text,integer) from public,anon,authenticated;
grant execute on function public.talkzy_room_activity_gift_send(uuid,uuid,uuid,text,integer) to service_role;
