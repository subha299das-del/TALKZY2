-- Jungle Kingdom shared game engine.
-- 37s betting + 10s drawing + 5s result; database-authoritative round settlement.
-- Bettable: eight individual animals. Salad/Meat are non-bettable Founder-queued category results.
-- Shared Jungle Kingdom game: global 37s betting + 10s drawing + 5s result.
create table if not exists public.talkzy_jungle_kingdom_clock (
  singleton boolean primary key default true check (singleton),
  epoch_at timestamptz not null
);
insert into public.talkzy_jungle_kingdom_clock(singleton,epoch_at)
values(true,clock_timestamp()) on conflict(singleton) do nothing;

create table if not exists public.talkzy_jungle_kingdom_rounds (
  id uuid primary key default gen_random_uuid(),
  round_number bigserial unique not null,
  phase text not null default 'betting' check (phase in ('betting','drawing','result','completed')),
  started_at timestamptz not null,
  bet_closes_at timestamptz not null,
  animation_ends_at timestamptz,
  result_ends_at timestamptz,
  winning_animal text check (winning_animal is null or winning_animal in ('Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse')),
  created_at timestamptz not null default now()
);
create table if not exists public.talkzy_jungle_kingdom_bets (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_jungle_kingdom_rounds(id),
  user_id uuid not null references auth.users(id),
  animal text not null check (animal in ('Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse')),
  amount bigint not null check (amount in (100,500,1000,5000)),
  request_key text not null,
  created_at timestamptz not null default now(),
  unique(user_id,request_key)
);
create index if not exists talkzy_jungle_kingdom_bets_round_user_idx
  on public.talkzy_jungle_kingdom_bets(round_id,user_id);
alter table public.talkzy_jungle_kingdom_clock enable row level security;
alter table public.talkzy_jungle_kingdom_rounds enable row level security;
alter table public.talkzy_jungle_kingdom_bets enable row level security;
revoke all on public.talkzy_jungle_kingdom_clock,public.talkzy_jungle_kingdom_rounds,public.talkzy_jungle_kingdom_bets from public,anon,authenticated;
grant all on public.talkzy_jungle_kingdom_clock,public.talkzy_jungle_kingdom_rounds,public.talkzy_jungle_kingdom_bets to service_role;

create or replace function public.talkzy_jungle_kingdom_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_no bigint; v_start timestamptz;
 r public.talkzy_jungle_kingdom_rounds; v_winner text; w record; v_balance bigint;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_jungle_kingdom_global_round'));
 select epoch_at into v_epoch from public.talkzy_jungle_kingdom_clock where singleton=true for update;
 v_no:=greatest(1,floor(extract(epoch from (v_now-v_epoch))/52)::bigint+1);
 v_start:=v_epoch+((v_no-1)*interval '52 seconds');
 select * into r from public.talkzy_jungle_kingdom_rounds where round_number=v_no for update;
 if not found then
   insert into public.talkzy_jungle_kingdom_rounds(round_number,phase,started_at,bet_closes_at)
   values(v_no,'betting',v_start,v_start+interval '37 seconds') returning * into r;
 end if;
 if r.phase='betting' and v_now>=r.bet_closes_at then
   update public.talkzy_jungle_kingdom_rounds set phase='drawing',animation_ends_at=r.started_at+interval '47 seconds'
   where id=r.id returning * into r;
 end if;
 if r.phase='drawing' and v_now>=r.animation_ends_at then
   v_winner:=(array['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'])[1+floor(random()*8)::int];
   update public.talkzy_jungle_kingdom_rounds set phase='result',winning_animal=v_winner,result_ends_at=r.started_at+interval '52 seconds'
   where id=r.id returning * into r;
   for w in
     select user_id,sum(amount * case animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
       when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end)::bigint payout
     from public.talkzy_jungle_kingdom_bets where round_id=r.id and animal=v_winner group by user_id
   loop
     if w.payout>0 then
       insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
       update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now where user_id=w.user_id returning balance into v_balance;
       insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
       values(w.user_id,w.payout,v_balance,'jungle_kingdom_win',r.id,'Jungle Kingdom winning payout');
     end if;
   end loop;
 end if;
 if r.phase='result' and v_now>=r.result_ends_at then
   update public.talkzy_jungle_kingdom_rounds set phase='completed' where id=r.id;
   v_no:=v_no+1; v_start:=v_epoch+((v_no-1)*interval '52 seconds');
   insert into public.talkzy_jungle_kingdom_rounds(round_number,phase,started_at,bet_closes_at)
   values(v_no,'betting',v_start,v_start+interval '37 seconds') returning * into r;
 end if;
 return jsonb_build_object('id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,
   'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,
   'winning_animal',r.winning_animal);
end $$;
revoke all on function public.talkzy_jungle_kingdom_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_advance_round() to service_role;

create or replace function public.talkzy_jungle_kingdom_place_bet(p_user_id uuid,p_animal text,p_amount bigint,p_request_key text)
returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_jungle_kingdom_rounds; v_balance bigint; prior public.talkzy_jungle_kingdom_bets; v_id uuid;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 if p_user_id is null or p_animal not in ('Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse')
   or p_amount not in (100,500,1000,5000) or p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100
 then raise exception 'INVALID_BET'; end if;
 select * into prior from public.talkzy_jungle_kingdom_bets where user_id=p_user_id and request_key=p_request_key;
 if found then select balance into v_balance from public.talkzy_wallets where user_id=p_user_id;
   return jsonb_build_object('accepted',true,'duplicate',true,'balance',coalesce(v_balance,0)); end if;
 perform public.talkzy_jungle_kingdom_advance_round();
 select * into r from public.talkzy_jungle_kingdom_rounds where phase='betting' order by round_number desc limit 1 for update;
 if not found or clock_timestamp()>=r.bet_closes_at then raise exception 'BETTING_CLOSED'; end if;
 insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
 select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
 if v_balance<p_amount then raise exception 'INSUFFICIENT_COINS'; end if;
 update public.talkzy_wallets set balance=balance-p_amount,updated_at=clock_timestamp()
 where user_id=p_user_id returning balance into v_balance;
 insert into public.talkzy_jungle_kingdom_bets(round_id,user_id,animal,amount,request_key)
 values(r.id,p_user_id,p_animal,p_amount,p_request_key) returning id into v_id;
 insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
 values(p_user_id,-p_amount,v_balance,'jungle_kingdom_bet',v_id,'Jungle Kingdom bet: '||p_animal);
 return jsonb_build_object('accepted',true,'duplicate',false,'balance',v_balance,'round_id',r.id);
end $$;
revoke all on function public.talkzy_jungle_kingdom_place_bet(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_place_bet(uuid,text,bigint,text) to service_role;

create or replace function public.talkzy_jungle_kingdom_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_jungle_kingdom_rounds; v_balance bigint; v_today bigint; v_bets jsonb; v_win bigint:=0;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select * into r from public.talkzy_jungle_kingdom_rounds where phase in ('betting','drawing','result') order by round_number desc limit 1;
 select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
 select coalesce(jsonb_object_agg(animal,total),'{}'::jsonb) into v_bets from
   (select animal,sum(amount)::bigint total from public.talkzy_jungle_kingdom_bets where round_id=r.id and user_id=p_user_id group by animal) b;
 if r.phase='result' and r.winning_animal is not null then
   select coalesce(sum(amount * case animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
     when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end),0)::bigint
   into v_win from public.talkzy_jungle_kingdom_bets where round_id=r.id and user_id=p_user_id and animal=r.winning_animal;
 end if;
 select coalesce(sum(amount),0)::bigint into v_today from public.talkzy_coin_ledger
 where user_id=p_user_id and event_type='jungle_kingdom_win'
 and created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
 return jsonb_build_object('round',case when r.id is null then null else jsonb_build_object(
   'id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
   'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,'winning_animal',r.winning_animal) end,
   'balance',coalesce(v_balance,0),'today_wins',v_today,'my_bets',coalesce(v_bets,'{}'::jsonb),'my_winning_amount',v_win);
end $$;
revoke all on function public.talkzy_jungle_kingdom_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_get_state(uuid) to service_role;


-- Founder-queued Jungle Kingdom special results.
-- Normal rounds continue to choose one of the eight individual animals at random.
-- Special results settle every winning bet in the matching animal category.

alter table public.talkzy_jungle_kingdom_clock
  add column if not exists pending_special_result text;

do $$
begin
  if not exists (select 1 from pg_constraint
    where conname='talkzy_jungle_kingdom_clock_pending_special_result_check'
      and conrelid='public.talkzy_jungle_kingdom_clock'::regclass) then
    alter table public.talkzy_jungle_kingdom_clock
      add constraint talkzy_jungle_kingdom_clock_pending_special_result_check
      check (pending_special_result is null or pending_special_result in ('Salad','Meat'));
  end if;
end $$;

alter table public.talkzy_jungle_kingdom_rounds
  drop constraint if exists talkzy_jungle_kingdom_rounds_winning_animal_check;
alter table public.talkzy_jungle_kingdom_rounds
  add constraint talkzy_jungle_kingdom_rounds_winning_animal_check
  check (winning_animal is null or winning_animal in
    ('Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse','Salad','Meat'));

create or replace function public.talkzy_jungle_kingdom_set_next_special(p_result text)
returns jsonb language plpgsql set search_path='' as $$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_result is not null and p_result not in ('Salad','Meat') then
    raise exception 'INVALID_SPECIAL_RESULT';
  end if;
  update public.talkzy_jungle_kingdom_clock set pending_special_result=p_result where singleton=true;
  if not found then raise exception 'JUNGLE_KINGDOM_CLOCK_NOT_INITIALIZED'; end if;
  return jsonb_build_object('queued',p_result is not null,'next_special_result',p_result);
end $$;
revoke all on function public.talkzy_jungle_kingdom_set_next_special(text) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_set_next_special(text) to service_role;

create or replace function public.talkzy_jungle_kingdom_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare
  v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_current_no bigint; v_last_no bigint;
  v_start timestamptz; v_elapsed numeric; v_phase text; v_winner text; v_old_phase text; v_pending_special text;
  r public.talkzy_jungle_kingdom_rounds; w record; v_balance bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_jungle_kingdom_global_round'));
  select epoch_at,pending_special_result into v_epoch,v_pending_special
    from public.talkzy_jungle_kingdom_clock where singleton=true for update;
  if v_epoch is null then raise exception 'JUNGLE_KINGDOM_CLOCK_NOT_INITIALIZED'; end if;
  v_current_no:=greatest(1,floor(extract(epoch from (v_now-v_epoch))/52)::bigint+1);
  select coalesce(max(round_number),0) into v_last_no from public.talkzy_jungle_kingdom_rounds;

  for r in select * from public.talkzy_jungle_kingdom_rounds where phase <> 'completed' order by round_number for update loop
    v_start:=v_epoch+((r.round_number-1)*interval '52 seconds');
    v_elapsed:=extract(epoch from (v_now-v_start));
    if v_elapsed<0 then continue; end if;
    v_old_phase:=r.phase; v_winner:=r.winning_animal;
    if v_elapsed>=47 and v_winner is null then
      if r.round_number=v_current_no and v_pending_special is not null then
        v_winner:=v_pending_special;
        update public.talkzy_jungle_kingdom_clock set pending_special_result=null where singleton=true;
        v_pending_special:=null;
      else
        v_winner:=(array['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'])[1+floor(random()*8)::int];
      end if;
    end if;
    v_phase:=case when v_elapsed>=52 then 'completed' when v_elapsed>=47 then 'result' when v_elapsed>=37 then 'drawing' else 'betting' end;
    if r.phase is distinct from v_phase or r.winning_animal is distinct from v_winner then
      update public.talkzy_jungle_kingdom_rounds set phase=v_phase,winning_animal=v_winner,
        bet_closes_at=v_start+interval '37 seconds',
        animation_ends_at=case when v_elapsed>=37 then v_start+interval '47 seconds' else null end,
        result_ends_at=case when v_elapsed>=47 then v_start+interval '52 seconds' else null end where id=r.id;
    end if;
    if v_winner is not null and v_old_phase not in ('result','completed') then
      for w in
        select user_id,sum(amount * case animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
          when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end)::bigint payout
        from public.talkzy_jungle_kingdom_bets where round_id=r.id and (
          animal=v_winner
          or (v_winner='Salad' and animal in ('Rabbit','Monkey','Sheep','Horse'))
          or (v_winner='Meat' and animal in ('Lion','Tiger','Bear','Wolf'))
        ) group by user_id
      loop
        if w.payout>0 then
          insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
          update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now
            where user_id=w.user_id returning balance into v_balance;
          insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
            values(w.user_id,w.payout,v_balance,'jungle_kingdom_win',r.id,'Jungle Kingdom winning payout: '||v_winner);
        end if;
      end loop;
    end if;
  end loop;

  if v_current_no>v_last_no then
    perform pg_catalog.setval(pg_catalog.pg_get_serial_sequence('public.talkzy_jungle_kingdom_rounds','round_number'),
      greatest(v_last_no,1),v_last_no>0);
    insert into public.talkzy_jungle_kingdom_rounds(round_number,phase,started_at,bet_closes_at,animation_ends_at,result_ends_at,winning_animal)
    select g.round_no,
      case when g.elapsed>=52 then 'completed' when g.elapsed>=47 then 'result' when g.elapsed>=37 then 'drawing' else 'betting' end,
      g.round_start,g.round_start+interval '37 seconds',
      case when g.elapsed>=37 then g.round_start+interval '47 seconds' else null end,
      case when g.elapsed>=47 then g.round_start+interval '52 seconds' else null end,
      case when g.elapsed>=47 and g.round_no=v_current_no and v_pending_special is not null then v_pending_special
        when g.elapsed>=47 then (array['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'])[1+floor(random()*8)::int]
        else null end
    from (select n as round_no,v_epoch+((n-1)*interval '52 seconds') as round_start,
      extract(epoch from (v_now-(v_epoch+((n-1)*interval '52 seconds')))) as elapsed
      from pg_catalog.generate_series(v_last_no+1,v_current_no) as n) g;
    if v_pending_special is not null and exists (
      select 1 from public.talkzy_jungle_kingdom_rounds where round_number=v_current_no and winning_animal=v_pending_special
    ) then
      update public.talkzy_jungle_kingdom_clock set pending_special_result=null where singleton=true;
    end if;
  end if;

  select * into r from public.talkzy_jungle_kingdom_rounds
    where phase in ('betting','drawing','result') order by round_number desc limit 1;
  if r.id is null then raise exception 'JUNGLE_KINGDOM_ACTIVE_ROUND_MISSING'; end if;
  return jsonb_build_object('id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,
    'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,
    'result_ends_at',r.result_ends_at,'winning_animal',r.winning_animal);
end $$;
revoke all on function public.talkzy_jungle_kingdom_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_advance_round() to service_role;

create or replace function public.talkzy_jungle_kingdom_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare
  r public.talkzy_jungle_kingdom_rounds; v_balance bigint; v_today bigint; v_bets jsonb;
  v_recent jsonb; v_leaders jsonb; v_win bigint:=0;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select * into r from public.talkzy_jungle_kingdom_rounds
    where phase in ('betting','drawing','result') order by round_number desc limit 1;
  select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
  select coalesce(jsonb_object_agg(animal,total),'{}'::jsonb) into v_bets
    from (select animal,sum(amount)::bigint total from public.talkzy_jungle_kingdom_bets
      where round_id=r.id and user_id=p_user_id group by animal) b;

  if r.phase='result' and r.winning_animal is not null then
    select coalesce(sum(amount * case animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
      when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end),0)::bigint
      into v_win from public.talkzy_jungle_kingdom_bets where round_id=r.id and user_id=p_user_id and (
        animal=r.winning_animal
        or (r.winning_animal='Salad' and animal in ('Rabbit','Monkey','Sheep','Horse'))
        or (r.winning_animal='Meat' and animal in ('Lion','Tiger','Bear','Wolf'))
      );
    select coalesce(jsonb_agg(jsonb_build_object('user_id',ranked.user_id,'display_name',ranked.display_name,
      'coins',ranked.coins,'rank',ranked.rank) order by ranked.rank),'[]'::jsonb) into v_leaders
    from (
      select totals.user_id,p.display_name,totals.coins,
        row_number() over(order by totals.coins desc,totals.user_id asc)::integer as rank
      from (
        select b.user_id,sum(b.amount * case b.animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
          when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end)::bigint as coins
        from public.talkzy_jungle_kingdom_bets b where b.round_id=r.id and (
          b.animal=r.winning_animal
          or (r.winning_animal='Salad' and b.animal in ('Rabbit','Monkey','Sheep','Horse'))
          or (r.winning_animal='Meat' and b.animal in ('Lion','Tiger','Bear','Wolf'))
        ) group by b.user_id
      ) totals join public.talkzy_profiles p on p.id=totals.user_id
      order by totals.coins desc,totals.user_id asc limit 3
    ) ranked;
  else
    v_leaders:='[]'::jsonb;
  end if;

  select coalesce(sum(amount),0)::bigint into v_today from public.talkzy_coin_ledger
    where user_id=p_user_id and event_type='jungle_kingdom_win'
      and created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(winning_animal order by round_number desc),'[]'::jsonb) into v_recent
    from (select round_number,winning_animal from public.talkzy_jungle_kingdom_rounds
      where winning_animal is not null order by round_number desc limit 8) recent;

  return jsonb_build_object(
    'round',case when r.id is null then null else jsonb_build_object('id',r.id,'number',r.round_number,
      'phase',r.phase,'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
      'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,'winning_animal',r.winning_animal) end,
    'balance',coalesce(v_balance,0),'today_wins',v_today,'my_bets',coalesce(v_bets,'{}'::jsonb),
    'my_winning_amount',v_win,'recent_winning_symbols',v_recent,'leaders',coalesce(v_leaders,'[]'::jsonb)
  );
end $$;
revoke all on function public.talkzy_jungle_kingdom_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_get_state(uuid) to service_role;

create or replace function public.talkzy_jungle_kingdom_get_history(p_user_id uuid,p_limit integer default 20,p_offset integer default 0)
returns jsonb language sql security invoker set search_path='' as $$
  with user_rounds as (
    select r.id,r.round_number,r.started_at,r.winning_animal,
      coalesce(sum(b.total_amount * case b.animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
        when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end)
        filter (where b.animal=r.winning_animal
          or (r.winning_animal='Salad' and b.animal in ('Rabbit','Monkey','Sheep','Horse'))
          or (r.winning_animal='Meat' and b.animal in ('Lion','Tiger','Bear','Wolf'))),0)::bigint as winning_amount,
      jsonb_agg(jsonb_build_object('animal',b.animal,'amount',b.total_amount) order by b.animal) as bets
    from public.talkzy_jungle_kingdom_rounds r
    join (select round_id,animal,sum(amount)::bigint total_amount from public.talkzy_jungle_kingdom_bets
      where user_id=p_user_id group by round_id,animal) b on b.round_id=r.id
    where r.phase='completed' or r.winning_animal is not null
    group by r.id
  )
  select coalesce(jsonb_agg(jsonb_build_object('round_number',round_number,'started_at',started_at,
    'winning_animal',winning_animal,'bets',bets,'winning_amount',winning_amount) order by round_number desc),'[]'::jsonb)
  from (select * from user_rounds order by round_number desc
    limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)) page;
$$;
revoke all on function public.talkzy_jungle_kingdom_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_get_history(uuid,integer,integer) to service_role;


-- Bring Jungle Kingdom's shared account, round display, history and daily leaderboard
-- behavior in line with Royal Fruit Crown while preserving its animal and special-result rules.

create or replace function public.talkzy_jungle_kingdom_stamp_payout_time()
returns trigger
language plpgsql
set search_path=''
as $$
declare v_result_at timestamptz;
begin
  if new.event_type='jungle_kingdom_win' and new.reference_id is not null then
    select r.started_at + interval '47 seconds' into v_result_at
    from public.talkzy_jungle_kingdom_rounds r where r.id=new.reference_id;
    if v_result_at is not null then new.created_at:=v_result_at; end if;
  end if;
  return new;
end;
$$;
revoke all on function public.talkzy_jungle_kingdom_stamp_payout_time() from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_stamp_payout_time() to service_role;
drop trigger if exists talkzy_jungle_kingdom_stamp_payout_time on public.talkzy_coin_ledger;
create trigger talkzy_jungle_kingdom_stamp_payout_time
before insert on public.talkzy_coin_ledger
for each row when (new.event_type='jungle_kingdom_win')
execute function public.talkzy_jungle_kingdom_stamp_payout_time();

create or replace function public.talkzy_jungle_kingdom_get_state(p_user_id uuid)
returns jsonb
language plpgsql
set search_path=''
as $$
declare
  r public.talkzy_jungle_kingdom_rounds;
  v_balance bigint;
  v_today bigint;
  v_bets jsonb;
  v_recent jsonb;
  v_leaders jsonb;
  v_win bigint:=0;
  v_daily_round_number bigint;
  v_ist_day_start timestamptz;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  v_ist_day_start:=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select * into r from public.talkzy_jungle_kingdom_rounds
    where phase in ('betting','drawing','result') order by round_number desc limit 1;
  select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
  select greatest(count(*),1)::bigint into v_daily_round_number from public.talkzy_jungle_kingdom_rounds
    where started_at>=v_ist_day_start;
  select coalesce(jsonb_object_agg(animal,total),'{}'::jsonb) into v_bets
    from (select animal,sum(amount)::bigint total from public.talkzy_jungle_kingdom_bets
      where round_id=r.id and user_id=p_user_id group by animal) b;

  if r.phase='result' and r.winning_animal is not null then
    select coalesce(sum(amount * case animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
      when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end),0)::bigint
    into v_win from public.talkzy_jungle_kingdom_bets where round_id=r.id and user_id=p_user_id and (
      animal=r.winning_animal
      or (r.winning_animal='Salad' and animal in ('Rabbit','Monkey','Sheep','Horse'))
      or (r.winning_animal='Meat' and animal in ('Lion','Tiger','Bear','Wolf'))
    );

    select coalesce(jsonb_agg(jsonb_build_object(
      'user_id',ranked.user_id,'display_name',ranked.display_name,'talkzy_id',ranked.talkzy_id,
      'avatar_url',ranked.avatar_url,'coins',ranked.coins,'rank',ranked.rank
    ) order by ranked.rank),'[]'::jsonb) into v_leaders
    from (
      select totals.user_id,p.display_name,p.talkzy_id,p.avatar_url,totals.coins,
        row_number() over(order by totals.coins desc,totals.user_id asc)::integer as rank
      from (
        select b.user_id,
          sum(b.amount * case b.animal when 'Lion' then 45 when 'Rabbit' then 5 when 'Monkey' then 5
            when 'Tiger' then 25 when 'Sheep' then 5 when 'Bear' then 15 when 'Wolf' then 10 when 'Horse' then 5 end)::bigint as coins
        from public.talkzy_jungle_kingdom_bets b where b.round_id=r.id and (
          b.animal=r.winning_animal
          or (r.winning_animal='Salad' and b.animal in ('Rabbit','Monkey','Sheep','Horse'))
          or (r.winning_animal='Meat' and b.animal in ('Lion','Tiger','Bear','Wolf'))
        ) group by b.user_id
      ) totals join public.talkzy_profiles p on p.id=totals.user_id
      order by totals.coins desc,totals.user_id asc limit 3
    ) ranked;
  else
    v_leaders:='[]'::jsonb;
  end if;

  select coalesce(sum(amount),0)::bigint into v_today from public.talkzy_coin_ledger
    where user_id=p_user_id and event_type='jungle_kingdom_win' and amount>0
      and created_at>=v_ist_day_start;
  select coalesce(jsonb_agg(winning_animal order by started_at desc,round_number desc),'[]'::jsonb) into v_recent
    from (select round_number,started_at,winning_animal from public.talkzy_jungle_kingdom_rounds
      where winning_animal is not null and phase in ('result','completed')
      order by started_at desc,round_number desc limit 8) recent;

  return jsonb_build_object(
    'round',case when r.id is null then null else jsonb_build_object(
      'id',r.id,'number',v_daily_round_number,'phase',r.phase,'started_at',r.started_at,
      'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,
      'result_ends_at',r.result_ends_at,'winning_animal',r.winning_animal) end,
    'daily_round_number',v_daily_round_number,
    'balance',coalesce(v_balance,0),'today_wins',coalesce(v_today,0),
    'my_bets',coalesce(v_bets,'{}'::jsonb),'my_winning_amount',v_win,
    'recent_winning_symbols',v_recent,'leaders',coalesce(v_leaders,'[]'::jsonb)
  );
end $$;
revoke all on function public.talkzy_jungle_kingdom_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_get_state(uuid) to service_role;

create or replace function public.talkzy_jungle_kingdom_get_history(
  p_user_id uuid,p_limit integer default 20,p_offset integer default 0
)
returns jsonb
language plpgsql
set search_path=''
as $$
declare result jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  select coalesce(jsonb_agg(row_data order by played_at desc,global_round_number desc),'[]'::jsonb)
  into result
  from (
    select r.started_at as played_at,r.round_number as global_round_number,
      jsonb_build_object(
        'round_number',r.daily_round_number,'started_at',r.started_at,
        'bets',coalesce(b.bets,'[]'::jsonb),'winning_animal',r.winning_animal,
        'winning_amount',nullif(coalesce(w.amount,0),0)
      ) as row_data
    from (
      select rounds.*,
        row_number() over(partition by (rounds.started_at at time zone 'Asia/Kolkata')::date
          order by rounds.started_at,rounds.round_number)::bigint as daily_round_number
      from public.talkzy_jungle_kingdom_rounds rounds
    ) r
    join (select distinct round_id from public.talkzy_jungle_kingdom_bets where user_id=p_user_id) mine
      on mine.round_id=r.id
    left join lateral (
      select jsonb_agg(jsonb_build_object('animal',x.animal,'amount',x.amount) order by x.animal) as bets
      from (select animal,sum(amount)::bigint as amount from public.talkzy_jungle_kingdom_bets
        where round_id=r.id and user_id=p_user_id group by animal) x
    ) b on true
    left join lateral (
      select sum(l.amount)::bigint as amount from public.talkzy_coin_ledger l
      where l.user_id=p_user_id and l.event_type='jungle_kingdom_win'
        and l.reference_id=r.id and l.amount>0
    ) w on true
    where r.phase in ('result','completed') and r.winning_animal is not null
    order by r.started_at desc,r.round_number desc
    limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)
  ) rows_page;
  return result;
end $$;
revoke all on function public.talkzy_jungle_kingdom_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_get_history(uuid,integer,integer) to service_role;

create or replace function public.talkzy_jungle_kingdom_get_daily_top_winners(p_limit integer default 10)
returns jsonb
language plpgsql
set search_path=''
as $$
declare result jsonb; ist_day_start timestamptz;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  ist_day_start:=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(jsonb_build_object(
    'user_id',ranked.user_id,'display_name',ranked.display_name,'talkzy_id',ranked.talkzy_id,
    'avatar_url',ranked.avatar_url,'coins',ranked.coins,'rank',ranked.rank
  ) order by ranked.rank),'[]'::jsonb) into result
  from (
    select totals.user_id,p.display_name,p.talkzy_id,p.avatar_url,totals.coins,
      row_number() over(order by totals.coins desc,totals.first_win_at asc,totals.user_id asc)::integer as rank
    from (
      select l.user_id,sum(l.amount)::bigint as coins,min(l.created_at) as first_win_at
      from public.talkzy_coin_ledger l
      where l.event_type='jungle_kingdom_win' and l.amount>0 and l.created_at>=ist_day_start
      group by l.user_id
    ) totals join public.talkzy_profiles p on p.id=totals.user_id
    order by totals.coins desc,totals.first_win_at asc,totals.user_id asc
    limit greatest(1,least(coalesce(p_limit,10),100))
  ) ranked;
  return result;
end $$;
revoke all on function public.talkzy_jungle_kingdom_get_daily_top_winners(integer) from public,anon,authenticated;
grant execute on function public.talkzy_jungle_kingdom_get_daily_top_winners(integer) to service_role;
