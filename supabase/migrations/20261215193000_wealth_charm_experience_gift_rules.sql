-- TALKZY Wealth and Charm EXP from verified Gold Gift transactions.
-- Lifetime coin totals preserve partial progress across multiple small gifts.
create table if not exists public.talkzy_user_experience (
  user_id uuid primary key references auth.users(id) on delete cascade,
  wealth_coins_sent bigint not null default 0 check (wealth_coins_sent >= 0),
  charm_coins_received bigint not null default 0 check (charm_coins_received >= 0),
  wealth_exp bigint not null default 0 check (wealth_exp >= 0),
  charm_exp bigint not null default 0 check (charm_exp >= 0),
  wealth_level smallint not null default 0 check (wealth_level between 0 and 270),
  charm_level smallint not null default 0 check (charm_level between 0 and 270),
  updated_at timestamptz not null default now()
);

alter table public.talkzy_room_gift_transactions
  add column if not exists recipient_id uuid references auth.users(id) on delete restrict;

alter table public.talkzy_user_experience enable row level security;
revoke all on public.talkzy_user_experience from public, anon, authenticated;
grant select on public.talkzy_user_experience to authenticated;
grant all on public.talkzy_user_experience to service_role;

create or replace function public.talkzy_experience_level_for_exp(p_exp bigint, p_multiplier numeric default 1)
returns smallint
language plpgsql immutable
set search_path = ''
as $$
declare
  v_level integer := 0;
  v_required numeric;
  i integer;
begin
  for i in 1..270 loop
    v_required := round(10000::numeric * i * i * (1 + (i - 1)::numeric / 270) * p_multiplier);
    exit when p_exp < v_required;
    v_level := i;
  end loop;
  return v_level::smallint;
end;
$$;

create or replace function public.talkzy_award_gift_experience()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sender uuid;
  v_receiver uuid;
  v_coins bigint;
  v_wealth_total bigint;
  v_charm_total bigint;
begin
  v_sender := new.sender_id;
  v_receiver := new.recipient_id;
  v_coins := coalesce(new.total_coins, 0);

  if v_coins <= 0 then
    return new;
  end if;

  if v_sender is not null then
    insert into public.talkzy_user_experience(user_id) values (v_sender)
      on conflict (user_id) do nothing;
    update public.talkzy_user_experience
      set wealth_coins_sent = wealth_coins_sent + v_coins,
          wealth_exp = (wealth_coins_sent + v_coins) / 10,
          wealth_level = public.talkzy_experience_level_for_exp((wealth_coins_sent + v_coins) / 10, 1),
          updated_at = now()
      where user_id = v_sender;
  end if;

  if v_receiver is not null then
    insert into public.talkzy_user_experience(user_id) values (v_receiver)
      on conflict (user_id) do nothing;
    update public.talkzy_user_experience
      set charm_coins_received = charm_coins_received + v_coins,
          charm_exp = (charm_coins_received + v_coins) / 30,
          charm_level = public.talkzy_experience_level_for_exp((charm_coins_received + v_coins) / 30, 3),
          updated_at = now()
      where user_id = v_receiver;
  end if;

  return new;
end;
$$;

drop trigger if exists talkzy_room_gift_experience_award on public.talkzy_room_gift_transactions;
create trigger talkzy_room_gift_experience_award
after insert on public.talkzy_room_gift_transactions
for each row execute function public.talkzy_award_gift_experience();

drop trigger if exists talkzy_moment_gift_experience_award on public.talkzy_moment_gifts;
create trigger talkzy_moment_gift_experience_award
after insert on public.talkzy_moment_gifts
for each row execute function public.talkzy_award_gift_experience();

-- Activity contributions are sent Gold Gifts; they award Wealth EXP to the sender.
create or replace function public.talkzy_award_activity_gift_wealth_experience()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_total bigint;
begin
  v_total := coalesce(new.total_coins, 0);
  if v_total > 0 then
    insert into public.talkzy_user_experience(user_id) values (new.sender_id)
      on conflict (user_id) do nothing;
    update public.talkzy_user_experience
      set wealth_coins_sent = wealth_coins_sent + v_total,
          wealth_exp = (wealth_coins_sent + v_total) / 10,
          wealth_level = public.talkzy_experience_level_for_exp((wealth_coins_sent + v_total) / 10, 1),
          updated_at = now()
      where user_id = new.sender_id;
  end if;
  return new;
end;
$$;

drop trigger if exists talkzy_activity_gift_wealth_exp_award on public.talkzy_room_activity_contributions;
create trigger talkzy_activity_gift_wealth_exp_award
after insert on public.talkzy_room_activity_contributions
for each row execute function public.talkzy_award_activity_gift_wealth_experience();

-- Rebuild the room-gift RPC with a server-validated recipient so Charm EXP
-- is awarded to the actual receiver, never a client-supplied profile update.
drop function if exists public.talkzy_room_gift_send(uuid,uuid,text,integer);
create function public.talkzy_room_gift_send(
  p_room_id uuid, p_user_id uuid, p_recipient_id uuid, p_gift_name text, p_quantity integer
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
  if p_room_id is null or p_user_id is null or p_recipient_id is null
     or p_gift_name not in ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box')
     or p_quantity is null or p_quantity < 1 or p_quantity > 7777 then
    raise exception 'INVALID_GIFT';
  end if;
  if not exists(select 1 from public.talkzy_rooms where id=p_room_id and status='active') then
    raise exception 'ROOM_UNAVAILABLE';
  end if;
  if not exists(select 1 from public.talkzy_room_presence where room_id=p_room_id and user_id=p_recipient_id) then
    raise exception 'RECIPIENT_NOT_PRESENT';
  end if;

  v_total := p_quantity::bigint * v_price;
  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
  if v_balance < v_total then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance=balance-v_total,updated_at=now()
    where user_id=p_user_id returning balance into v_balance;

  insert into public.talkzy_room_gift_transactions
    (room_id,sender_id,recipient_id,gift_name,quantity,unit_price,total_coins,day_ist)
  values(p_room_id,p_user_id,p_recipient_id,p_gift_name,p_quantity,v_price,v_total,v_day)
  returning id into v_transaction_id;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
  values(p_user_id,-v_total,v_balance,'room_gift_send',v_transaction_id,p_gift_name||' x'||p_quantity||' sent in room');

  insert into public.talkzy_room_treasure_progress(room_id,day_ist)
  values(p_room_id,v_day) on conflict(room_id) do nothing;
  select * into v_state from public.talkzy_room_treasure_progress where room_id=p_room_id for update;
  if v_state.day_ist<>v_day then
    update public.talkzy_room_treasure_progress
      set day_ist=v_day,current_level=1,level_progress=0,daily_gift_total=0,updated_at=now()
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
  v_target:=case v_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 when 4 then 36000000 else 50000000 end;
  return jsonb_build_object(
    'transaction_id',v_transaction_id,'balance',v_balance,'gift_total',v_total,
    'recipient_id',p_recipient_id,'current_level',v_level,'level_progress',v_progress,
    'daily_gift_total',v_state.daily_gift_total,'launch_sequence',v_sequence,
    'target',v_target,'launches',v_launches
  );
end;
$$;

revoke all on function public.talkzy_experience_level_for_exp(bigint,numeric) from public, anon, authenticated;
revoke all on function public.talkzy_award_gift_experience() from public, anon, authenticated;
revoke all on function public.talkzy_award_activity_gift_wealth_experience() from public, anon, authenticated;
revoke all on function public.talkzy_room_gift_send(uuid,uuid,uuid,text,integer) from public, anon, authenticated;
grant execute on function public.talkzy_room_gift_send(uuid,uuid,uuid,text,integer) to service_role;
