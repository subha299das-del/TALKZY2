-- TALKZY Wealth and Charm EXP awards from completed Gold Gift transactions.
-- Uses the existing talkzy_user_experience and talkzy_experience_ledger tables.
-- Existing Activity EXP (active_exp) is deliberately left unchanged.

alter table public.talkzy_user_experience
  add column if not exists wealth_coin_remainder smallint not null default 0,
  add column if not exists charm_coin_remainder smallint not null default 0;

alter table public.talkzy_room_gift_transactions
  add column if not exists recipient_id uuid references auth.users(id) on delete restrict;

create table if not exists public.talkzy_experience_coin_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (category in ('wealth','charm')),
  source_type text not null,
  source_id text not null,
  coin_amount bigint not null check (coin_amount > 0),
  created_at timestamptz not null default now(),
  unique(user_id, category, source_type, source_id)
);
alter table public.talkzy_experience_coin_events enable row level security;
revoke all on public.talkzy_experience_coin_events from public, anon, authenticated;
grant all on public.talkzy_experience_coin_events to service_role;

create or replace function public.talkzy_experience_level_for_exp(p_exp bigint, p_category text)
returns smallint
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_level integer := 0;
  v_wealth_required numeric;
  v_required numeric;
  i integer;
begin
  if p_category not in ('wealth','charm') then
    raise exception 'INVALID_EXPERIENCE_CATEGORY';
  end if;
  for i in 1..270 loop
    v_wealth_required := round(10000::numeric * i * i * (1 + (i - 1)::numeric / 270));
    v_required := case when p_category = 'charm' then v_wealth_required * 3 else v_wealth_required end;
    exit when coalesce(p_exp,0) < v_required;
    v_level := i;
  end loop;
  return v_level::smallint;
end;
$$;

create or replace function public.talkzy_award_experience_from_coins(
  p_user_id uuid,
  p_category text,
  p_coin_amount bigint,
  p_source_type text,
  p_source_id text
) returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rate bigint;
  v_remainder bigint;
  v_total bigint;
  v_award bigint;
  v_new_exp bigint;
  v_event_id uuid;
begin
  if p_user_id is null or p_coin_amount is null or p_coin_amount <= 0
     or p_category not in ('wealth','charm')
     or coalesce(p_source_type,'') = '' or coalesce(p_source_id,'') = '' then
    raise exception 'INVALID_EXPERIENCE_AWARD';
  end if;

  insert into public.talkzy_experience_coin_events(user_id,category,source_type,source_id,coin_amount)
  values(p_user_id,p_category,p_source_type,p_source_id,p_coin_amount)
  on conflict(user_id,category,source_type,source_id) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    return 0;
  end if;

  v_rate := case when p_category = 'wealth' then 10 else 30 end;
  insert into public.talkzy_user_experience(user_id)
  values(p_user_id) on conflict(user_id) do nothing;

  select case when p_category = 'wealth' then wealth_coin_remainder else charm_coin_remainder end
  into v_remainder
  from public.talkzy_user_experience
  where user_id = p_user_id
  for update;

  v_total := coalesce(v_remainder,0) + p_coin_amount;
  v_award := v_total / v_rate;

  if p_category = 'wealth' then
    update public.talkzy_user_experience
    set wealth_coin_remainder = mod(v_total,v_rate)::smallint,
        wealth_exp = wealth_exp + v_award,
        updated_at = now()
    where user_id = p_user_id
    returning wealth_exp into v_new_exp;
  else
    update public.talkzy_user_experience
    set charm_coin_remainder = mod(v_total,v_rate)::smallint,
        charm_exp = charm_exp + v_award,
        updated_at = now()
    where user_id = p_user_id
    returning charm_exp into v_new_exp;
  end if;

  if v_award > 0 then
    insert into public.talkzy_experience_ledger(user_id,category,amount,source_type,source_id)
    values(p_user_id,p_category,v_award,p_source_type,p_source_id)
    on conflict(category,source_type,source_id,user_id) do nothing;
  end if;

  return v_award;
end;
$$;

create or replace function public.talkzy_award_room_and_moment_gift_experience()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.talkzy_award_experience_from_coins(
    new.sender_id,'wealth',new.total_coins,
    tg_table_name,new.id::text
  );

  if new.recipient_id is not null then
    perform public.talkzy_award_experience_from_coins(
      new.recipient_id,'charm',new.total_coins,
      tg_table_name,new.id::text
    );
  end if;

  return new;
end;
$$;

drop trigger if exists talkzy_experience_room_gift_award on public.talkzy_room_gift_transactions;
create trigger talkzy_experience_room_gift_award
after insert on public.talkzy_room_gift_transactions
for each row execute function public.talkzy_award_room_and_moment_gift_experience();

drop trigger if exists talkzy_experience_moment_gift_award on public.talkzy_moment_gifts;
create trigger talkzy_experience_moment_gift_award
after insert on public.talkzy_moment_gifts
for each row execute function public.talkzy_award_room_and_moment_gift_experience();

create or replace function public.talkzy_award_activity_gift_wealth_experience()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.talkzy_award_experience_from_coins(
    new.sender_id,'wealth',new.total_coins,
    'room_activity_contribution',new.id::text
  );
  return new;
end;
$$;

drop trigger if exists talkzy_experience_activity_gift_award on public.talkzy_room_activity_contributions;
create trigger talkzy_experience_activity_gift_award
after insert on public.talkzy_room_activity_contributions
for each row execute function public.talkzy_award_activity_gift_wealth_experience();

-- Preserve the existing room gift price, wallet, diamond-credit and rocket progression logic.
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
  v_price bigint := 60000;
  v_total bigint;
  v_balance bigint;
  v_state public.talkzy_room_treasure_progress;
  v_transaction_id uuid;
  v_target bigint;
  v_level smallint;
  v_progress bigint;
  v_remaining bigint;
  v_slice bigint;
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
    v_slice:=least(v_remaining,v_target-v_progress);
    insert into public.talkzy_room_rocket_contributions(room_id,day_ist,launch_sequence,user_id,coins)
    values(p_room_id,v_day,v_sequence+1,p_user_id,v_slice)
    on conflict(room_id,day_ist,launch_sequence,user_id)
    do update set coins=public.talkzy_room_rocket_contributions.coins+excluded.coins;
    v_remaining:=v_remaining-v_slice;
    v_progress:=v_progress+v_slice;
    if v_progress>=v_target then
      v_sequence:=v_sequence+1;
      insert into public.talkzy_room_treasure_launches(room_id,day_ist,level,launch_sequence,triggered_by)
      values(p_room_id,v_day,v_level,v_sequence,p_user_id);
      v_launches:=v_launches||jsonb_build_array(jsonb_build_object('level',v_level,'launch_sequence',v_sequence));
      v_level:=case when v_level=5 then 1 else v_level+1 end;
      v_progress:=0;
    end if;
  end loop;

  update public.talkzy_room_treasure_progress
    set day_ist=v_day,current_level=v_level,level_progress=v_progress,
        daily_gift_total=daily_gift_total+v_total,launch_sequence=v_sequence,updated_at=now()
    where room_id=p_room_id returning * into v_state;
  v_target:=case v_level when 1 then 5000000 when 2 then 12000000 when 3 then 20000000 when 4 then 36000000 else 50000000 end;
  return jsonb_build_object(
    'transaction_id',v_transaction_id,'balance',v_balance,'gift_total',v_total,
    'unit_price',v_price,'recipient_id',p_recipient_id,
    'current_level',v_level,'level_progress',v_progress,'daily_gift_total',v_state.daily_gift_total,
    'launch_sequence',v_sequence,'target',v_target,'launches',v_launches
  );
end;
$$;

revoke all on function public.talkzy_experience_level_for_exp(bigint,text) from public, anon, authenticated;
revoke all on function public.talkzy_award_experience_from_coins(uuid,text,bigint,text,text) from public, anon, authenticated;
revoke all on function public.talkzy_award_room_and_moment_gift_experience() from public, anon, authenticated;
revoke all on function public.talkzy_award_activity_gift_wealth_experience() from public, anon, authenticated;
revoke all on function public.talkzy_room_gift_send(uuid,uuid,uuid,text,integer) from public, anon, authenticated;
grant execute on function public.talkzy_room_gift_send(uuid,uuid,uuid,text,integer) to service_role;
