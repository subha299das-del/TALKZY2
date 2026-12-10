-- Per-launch contribution attribution and one-random-reward-per-user selection.
create table if not exists public.talkzy_room_rocket_contributions (
  room_id uuid not null,
  day_ist date not null,
  launch_sequence bigint not null,
  user_id uuid not null references auth.users(id) on delete restrict,
  coins bigint not null check (coins > 0),
  primary key (room_id, day_ist, launch_sequence, user_id),
  foreign key (room_id, day_ist, launch_sequence)
    references public.talkzy_room_treasure_launches(room_id, day_ist, launch_sequence)
    on delete cascade deferrable initially deferred
);

create table if not exists public.talkzy_room_rocket_recipients (
  launch_id uuid not null references public.talkzy_room_treasure_launches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete restrict,
  reward_type text not null check (reward_type in ('top_1','top_2','top_3','coins','frame','room_theme')),
  contribution_coins bigint not null default 0,
  selected_at timestamptz not null default now(),
  primary key (launch_id, user_id),
  unique (launch_id, reward_type, user_id)
);

create index if not exists talkzy_room_rocket_contributions_rank_idx
  on public.talkzy_room_rocket_contributions(room_id, day_ist, launch_sequence, coins desc);
create index if not exists talkzy_room_rocket_recipients_user_idx
  on public.talkzy_room_rocket_recipients(user_id, selected_at desc);

alter table public.talkzy_room_rocket_contributions enable row level security;
alter table public.talkzy_room_rocket_recipients enable row level security;
revoke all on public.talkzy_room_rocket_contributions, public.talkzy_room_rocket_recipients from public, anon, authenticated;
grant all on public.talkzy_room_rocket_contributions, public.talkzy_room_rocket_recipients to service_role;

create or replace function public.talkzy_select_room_rocket_recipients()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_coin_count integer := case new.level when 1 then 50 when 2 then 70 when 3 then 120 when 4 then 172 else 200 end;
  v_frame_count integer := case new.level when 1 then 3 when 2 then 5 when 3 then 10 when 4 then 14 else 35 end;
  v_theme_count integer := case new.level when 1 then 3 when 2 then 5 when 3 then 10 when 4 then 14 else 35 end;
  v_top record;
  v_candidate record;
  v_rank integer := 0;
  v_coin integer := 0;
  v_frame integer := 0;
  v_theme integer := 0;
  v_used uuid[] := array[]::uuid[];
begin
  for v_top in
    select c.user_id, sum(c.coins)::bigint as total
    from public.talkzy_room_rocket_contributions c
    where c.room_id=new.room_id and c.day_ist=new.day_ist and c.launch_sequence=new.launch_sequence
    group by c.user_id
    order by sum(c.coins) desc, c.user_id
    limit 3
  loop
    v_rank := v_rank + 1;
    insert into public.talkzy_room_rocket_recipients(launch_id,user_id,reward_type,contribution_coins)
    values(new.id,v_top.user_id,'top_'||v_rank,v_top.total)
    on conflict (launch_id,user_id) do nothing;
    v_used := array_append(v_used,v_top.user_id);
  end loop;

  for v_candidate in
    select p.user_id, coalesce(sum(c.coins),0)::bigint as contribution
    from public.talkzy_room_presence p
    left join public.talkzy_room_rocket_contributions c
      on c.room_id=new.room_id and c.day_ist=new.day_ist
     and c.launch_sequence=new.launch_sequence and c.user_id=p.user_id
    where p.room_id=new.room_id
      and p.last_seen_at >= now() - interval '75 seconds'
      and not (p.user_id = any(v_used))
    group by p.user_id
    order by (coalesce(sum(c.coins),0) > 0) desc, random()
  loop
    if v_coin < v_coin_count then
      insert into public.talkzy_room_rocket_recipients(launch_id,user_id,reward_type,contribution_coins)
      values(new.id,v_candidate.user_id,'coins',v_candidate.contribution);
      v_coin := v_coin + 1;
    elsif v_frame < v_frame_count then
      insert into public.talkzy_room_rocket_recipients(launch_id,user_id,reward_type,contribution_coins)
      values(new.id,v_candidate.user_id,'frame',v_candidate.contribution);
      v_frame := v_frame + 1;
    elsif v_theme < v_theme_count then
      insert into public.talkzy_room_rocket_recipients(launch_id,user_id,reward_type,contribution_coins)
      values(new.id,v_candidate.user_id,'room_theme',v_candidate.contribution);
      v_theme := v_theme + 1;
    else
      exit;
    end if;
    v_used := array_append(v_used,v_candidate.user_id);
  end loop;
  return new;
end;
$$;

revoke all on function public.talkzy_select_room_rocket_recipients() from public, anon, authenticated;
drop trigger if exists talkzy_select_room_rocket_recipients_trigger on public.talkzy_room_treasure_launches;
create trigger talkzy_select_room_rocket_recipients_trigger
after insert on public.talkzy_room_treasure_launches
for each row execute function public.talkzy_select_room_rocket_recipients();

create or replace function public.talkzy_room_gift_send(p_room_id uuid,p_user_id uuid,p_gift_name text,p_quantity integer)
returns jsonb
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
  v_slice bigint;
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
    'current_level',v_level,'level_progress',v_progress,'daily_gift_total',v_state.daily_gift_total,
    'launch_sequence',v_sequence,'target',v_target,'launches',v_launches
  );
end;
$$;
revoke all on function public.talkzy_room_gift_send(uuid,uuid,text,integer) from public, anon, authenticated;
grant execute on function public.talkzy_room_gift_send(uuid,uuid,text,integer) to service_role;
