-- Shared, server-authoritative room Treasure progression and room gifts.
create table if not exists public.talkzy_room_treasure_progress (
  room_id uuid primary key references public.talkzy_rooms(id) on delete cascade,
  day_ist date not null,
  current_level smallint not null default 1 check (current_level between 1 and 5),
  level_progress bigint not null default 0 check (level_progress >= 0),
  daily_gift_total bigint not null default 0 check (daily_gift_total >= 0),
  launch_sequence bigint not null default 0 check (launch_sequence >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.talkzy_room_gift_transactions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete restrict,
  gift_name text not null check (gift_name in ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box')),
  quantity integer not null check (quantity between 1 and 7777),
  unit_price bigint not null default 20 check (unit_price = 20),
  total_coins bigint not null check (total_coins = quantity * unit_price),
  day_ist date not null,
  created_at timestamptz not null default now()
);

create table if not exists public.talkzy_room_treasure_launches (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.talkzy_rooms(id) on delete cascade,
  day_ist date not null,
  level smallint not null check (level between 1 and 5),
  launch_sequence bigint not null,
  triggered_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique(room_id, day_ist, launch_sequence)
);

create index if not exists talkzy_room_gift_transactions_room_day_idx
  on public.talkzy_room_gift_transactions(room_id, day_ist, created_at desc);
create index if not exists talkzy_room_treasure_launches_room_day_idx
  on public.talkzy_room_treasure_launches(room_id, day_ist, launch_sequence);

alter table public.talkzy_room_treasure_progress enable row level security;
alter table public.talkzy_room_gift_transactions enable row level security;
alter table public.talkzy_room_treasure_launches enable row level security;

revoke all on public.talkzy_room_treasure_progress, public.talkzy_room_gift_transactions, public.talkzy_room_treasure_launches from public, anon, authenticated;
grant select on public.talkzy_room_treasure_progress, public.talkzy_room_treasure_launches to authenticated;
grant all on public.talkzy_room_treasure_progress, public.talkzy_room_gift_transactions, public.talkzy_room_treasure_launches to service_role;

create policy "room participants can read treasure progress"
on public.talkzy_room_treasure_progress for select to authenticated
using (
  exists (select 1 from public.talkzy_room_presence p where p.room_id = talkzy_room_treasure_progress.room_id and p.user_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_rooms r where r.id = talkzy_room_treasure_progress.room_id and r.owner_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_room_members m where m.room_id = talkzy_room_treasure_progress.room_id and m.user_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_room_admins a where a.room_id = talkzy_room_treasure_progress.room_id and a.user_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_room_visitors v where v.room_id = talkzy_room_treasure_progress.room_id and v.user_id = (select auth.uid()) and v.last_seen_at > now() - interval '5 minutes')
);

create policy "room participants can read treasure launches"
on public.talkzy_room_treasure_launches for select to authenticated
using (
  exists (select 1 from public.talkzy_room_presence p where p.room_id = talkzy_room_treasure_launches.room_id and p.user_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_rooms r where r.id = talkzy_room_treasure_launches.room_id and r.owner_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_room_members m where m.room_id = talkzy_room_treasure_launches.room_id and m.user_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_room_admins a where a.room_id = talkzy_room_treasure_launches.room_id and a.user_id = (select auth.uid()))
  or exists (select 1 from public.talkzy_room_visitors v where v.room_id = talkzy_room_treasure_launches.room_id and v.user_id = (select auth.uid()) and v.last_seen_at > now() - interval '5 minutes')
);

create or replace function public.talkzy_room_treasure_get_state(p_room_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_state public.talkzy_room_treasure_progress;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_room_id is null or not exists(select 1 from public.talkzy_rooms where id=p_room_id and status='active') then
    raise exception 'ROOM_UNAVAILABLE';
  end if;
  insert into public.talkzy_room_treasure_progress(room_id,day_ist)
  values(p_room_id,v_day) on conflict(room_id) do nothing;
  update public.talkzy_room_treasure_progress
    set day_ist=v_day,current_level=1,level_progress=0,daily_gift_total=0,updated_at=now()
    where room_id=p_room_id and day_ist<>v_day;
  select * into v_state from public.talkzy_room_treasure_progress where room_id=p_room_id;
  return jsonb_build_object(
    'room_id',v_state.room_id,'day_ist',v_state.day_ist,
    'current_level',v_state.current_level,'level_progress',v_state.level_progress,
    'daily_gift_total',v_state.daily_gift_total,'launch_sequence',v_state.launch_sequence,
    'target',case v_state.current_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 when 4 then 36000000 else 50000000 end
  );
end;
$$;

create or replace function public.talkzy_room_gift_send(
  p_room_id uuid,p_user_id uuid,p_gift_name text,p_quantity integer
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_day date := (now() at time zone 'Asia/Kolkata')::date;
  v_price bigint := 20;
  v_total bigint;
  v_balance bigint;
  v_state public.talkzy_room_treasure_progress;
  v_transaction_id uuid;
  v_target bigint;
  v_level smallint;
  v_progress bigint;
  v_remaining bigint;
  v_sequence bigint;
  v_launches jsonb := '[]'::jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_room_id is null or p_user_id is null
     or p_gift_name not in ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box')
     or p_quantity is null or p_quantity < 1 or p_quantity > 7777 then
    raise exception 'INVALID_GIFT';
  end if;
  if not exists(select 1 from public.talkzy_rooms where id=p_room_id and status='active') then
    raise exception 'ROOM_UNAVAILABLE';
  end if;
  v_total := p_quantity::bigint * v_price;
  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
  if v_balance < v_total then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance=balance-v_total,updated_at=now()
    where user_id=p_user_id returning balance into v_balance;

  insert into public.talkzy_room_gift_transactions(room_id,sender_id,gift_name,quantity,unit_price,total_coins,day_ist)
  values(p_room_id,p_user_id,p_gift_name,p_quantity,v_price,v_total,v_day)
  returning id into v_transaction_id;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
  values(p_user_id,-v_total,v_balance,'room_gift_send',v_transaction_id,p_gift_name||' x'||p_quantity||' sent in room');

  insert into public.talkzy_room_treasure_progress(room_id,day_ist)
  values(p_room_id,v_day) on conflict(room_id) do nothing;
  select * into v_state from public.talkzy_room_treasure_progress where room_id=p_room_id for update;
  if v_state.day_ist<>v_day then
    update public.talkzy_room_treasure_progress set day_ist=v_day,current_level=1,level_progress=0,daily_gift_total=0,updated_at=now()
      where room_id=p_room_id returning * into v_state;
  end if;
  v_level:=v_state.current_level;
  v_progress:=v_state.level_progress;
  v_sequence:=v_state.launch_sequence;
  v_remaining:=v_total;
  while v_remaining>0 loop
    v_target:=case v_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 when 4 then 36000000 else 50000000 end;
    if v_progress+v_remaining >= v_target then
      v_remaining:=v_remaining-(v_target-v_progress);
      v_sequence:=v_sequence+1;
      insert into public.talkzy_room_treasure_launches(room_id,day_ist,level,launch_sequence,triggered_by)
      values(p_room_id,v_day,v_level,v_sequence,p_user_id);
      v_launches:=v_launches||jsonb_build_array(jsonb_build_object('level',v_level,'launch_sequence',v_sequence));
      v_level:=case when v_level=5 then 1 else v_level+1 end;
      v_progress:=0;
    else
      v_progress:=v_progress+v_remaining;
      v_remaining:=0;
    end if;
  end loop;
  update public.talkzy_room_treasure_progress
    set day_ist=v_day,current_level=v_level,level_progress=v_progress,
        daily_gift_total=daily_gift_total+v_total,launch_sequence=v_sequence,updated_at=now()
    where room_id=p_room_id returning * into v_state;
  v_target:=case v_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 else 50000000 end;
  return jsonb_build_object(
    'transaction_id',v_transaction_id,'balance',v_balance,'gift_total',v_total,
    'current_level',v_level,'level_progress',v_progress,'daily_gift_total',v_state.daily_gift_total,
    'launch_sequence',v_sequence,'target',v_target,'launches',v_launches
  );
end;
$$;

revoke all on function public.talkzy_room_treasure_get_state(uuid) from public, anon, authenticated;
revoke all on function public.talkzy_room_gift_send(uuid,uuid,text,integer) from public, anon, authenticated;
grant execute on function public.talkzy_room_treasure_get_state(uuid) to service_role;
grant execute on function public.talkzy_room_gift_send(uuid,uuid,text,integer) to service_role;

do $$
begin
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='talkzy_room_treasure_progress') then
    alter publication supabase_realtime add table public.talkzy_room_treasure_progress;
  end if;
  if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='talkzy_room_treasure_launches') then
    alter publication supabase_realtime add table public.talkzy_room_treasure_launches;
  end if;
end $$;
