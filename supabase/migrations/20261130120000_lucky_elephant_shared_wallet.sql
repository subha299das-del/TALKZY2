-- Shared Lucky Elephant game: global 37s betting + 10s drawing + 5s result.
create table if not exists public.talkzy_lucky_elephant_clock (
  singleton boolean primary key default true check (singleton),
  epoch_at timestamptz not null
);
insert into public.talkzy_lucky_elephant_clock(singleton,epoch_at)
values(true,clock_timestamp()) on conflict(singleton) do nothing;

create table if not exists public.talkzy_lucky_elephant_rounds (
  id uuid primary key default gen_random_uuid(),
  round_number bigserial unique not null,
  phase text not null default 'betting' check (phase in ('betting','drawing','result','completed')),
  started_at timestamptz not null,
  bet_closes_at timestamptz not null,
  animation_ends_at timestamptz,
  result_ends_at timestamptz,
  winning_food text check (winning_food is null or winning_food in ('Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza')),
  created_at timestamptz not null default now()
);
create table if not exists public.talkzy_lucky_elephant_bets (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_lucky_elephant_rounds(id),
  user_id uuid not null references auth.users(id),
  food text not null check (food in ('Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza')),
  amount bigint not null check (amount in (100,500,1000,5000)),
  request_key text not null,
  created_at timestamptz not null default now(),
  unique(user_id,request_key)
);
create index if not exists talkzy_lucky_elephant_bets_round_user_idx
  on public.talkzy_lucky_elephant_bets(round_id,user_id);
alter table public.talkzy_lucky_elephant_clock enable row level security;
alter table public.talkzy_lucky_elephant_rounds enable row level security;
alter table public.talkzy_lucky_elephant_bets enable row level security;
revoke all on public.talkzy_lucky_elephant_clock,public.talkzy_lucky_elephant_rounds,public.talkzy_lucky_elephant_bets from public,anon,authenticated;
grant all on public.talkzy_lucky_elephant_clock,public.talkzy_lucky_elephant_rounds,public.talkzy_lucky_elephant_bets to service_role;

create or replace function public.talkzy_lucky_elephant_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_no bigint; v_start timestamptz;
 r public.talkzy_lucky_elephant_rounds; v_winner text; w record; v_balance bigint;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_lucky_elephant_global_round'));
 select epoch_at into v_epoch from public.talkzy_lucky_elephant_clock where singleton=true for update;
 v_no:=greatest(1,floor(extract(epoch from (v_now-v_epoch))/52)::bigint+1);
 v_start:=v_epoch+((v_no-1)*interval '52 seconds');
 select * into r from public.talkzy_lucky_elephant_rounds where round_number=v_no for update;
 if not found then
   insert into public.talkzy_lucky_elephant_rounds(round_number,phase,started_at,bet_closes_at)
   values(v_no,'betting',v_start,v_start+interval '37 seconds') returning * into r;
 end if;
 if r.phase='betting' and v_now>=r.bet_closes_at then
   update public.talkzy_lucky_elephant_rounds set phase='drawing',animation_ends_at=r.started_at+interval '47 seconds'
   where id=r.id returning * into r;
 end if;
 if r.phase='drawing' and v_now>=r.animation_ends_at then
   v_winner:=(array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int];
   update public.talkzy_lucky_elephant_rounds set phase='result',winning_food=v_winner,result_ends_at=r.started_at+interval '52 seconds'
   where id=r.id returning * into r;
   for w in
     select user_id,sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
       when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end)::bigint payout
     from public.talkzy_lucky_elephant_bets where round_id=r.id and food=v_winner group by user_id
   loop
     if w.payout>0 then
       insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
       update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now where user_id=w.user_id returning balance into v_balance;
       insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
       values(w.user_id,w.payout,v_balance,'lucky_elephant_win',r.id,'Lucky Elephant winning payout');
     end if;
   end loop;
 end if;
 if r.phase='result' and v_now>=r.result_ends_at then
   update public.talkzy_lucky_elephant_rounds set phase='completed' where id=r.id;
   v_no:=v_no+1; v_start:=v_epoch+((v_no-1)*interval '52 seconds');
   insert into public.talkzy_lucky_elephant_rounds(round_number,phase,started_at,bet_closes_at)
   values(v_no,'betting',v_start,v_start+interval '37 seconds') returning * into r;
 end if;
 return jsonb_build_object('id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,
   'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,
   'winning_food',r.winning_food);
end $$;
revoke all on function public.talkzy_lucky_elephant_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_advance_round() to service_role;

create or replace function public.talkzy_lucky_elephant_place_bet(p_user_id uuid,p_food text,p_amount bigint,p_request_key text)
returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_lucky_elephant_rounds; v_balance bigint; prior public.talkzy_lucky_elephant_bets; v_id uuid;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 if p_user_id is null or p_food not in ('Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza')
   or p_amount not in (100,500,1000,5000) or p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100
 then raise exception 'INVALID_BET'; end if;
 select * into prior from public.talkzy_lucky_elephant_bets where user_id=p_user_id and request_key=p_request_key;
 if found then select balance into v_balance from public.talkzy_wallets where user_id=p_user_id;
   return jsonb_build_object('accepted',true,'duplicate',true,'balance',coalesce(v_balance,0)); end if;
 perform public.talkzy_lucky_elephant_advance_round();
 select * into r from public.talkzy_lucky_elephant_rounds where phase='betting' order by round_number desc limit 1 for update;
 if not found or clock_timestamp()>=r.bet_closes_at then raise exception 'BETTING_CLOSED'; end if;
 insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
 select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
 if v_balance<p_amount then raise exception 'INSUFFICIENT_COINS'; end if;
 update public.talkzy_wallets set balance=balance-p_amount,updated_at=clock_timestamp()
 where user_id=p_user_id returning balance into v_balance;
 insert into public.talkzy_lucky_elephant_bets(round_id,user_id,food,amount,request_key)
 values(r.id,p_user_id,p_food,p_amount,p_request_key) returning id into v_id;
 insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
 values(p_user_id,-p_amount,v_balance,'lucky_elephant_bet',v_id,'Lucky Elephant bet: '||p_food);
 return jsonb_build_object('accepted',true,'duplicate',false,'balance',v_balance,'round_id',r.id);
end $$;
revoke all on function public.talkzy_lucky_elephant_place_bet(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_place_bet(uuid,text,bigint,text) to service_role;

create or replace function public.talkzy_lucky_elephant_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_lucky_elephant_rounds; v_balance bigint; v_today bigint; v_bets jsonb; v_win bigint:=0;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select * into r from public.talkzy_lucky_elephant_rounds where phase in ('betting','drawing','result') order by round_number desc limit 1;
 select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
 select coalesce(jsonb_object_agg(food,total),'{}'::jsonb) into v_bets from
   (select food,sum(amount)::bigint total from public.talkzy_lucky_elephant_bets where round_id=r.id and user_id=p_user_id group by food) b;
 if r.phase='result' and r.winning_food is not null then
   select coalesce(sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
     when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end),0)::bigint
   into v_win from public.talkzy_lucky_elephant_bets where round_id=r.id and user_id=p_user_id and food=r.winning_food;
 end if;
 select coalesce(sum(amount),0)::bigint into v_today from public.talkzy_coin_ledger
 where user_id=p_user_id and event_type='lucky_elephant_win'
 and created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
 return jsonb_build_object('round',case when r.id is null then null else jsonb_build_object(
   'id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,
   'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,'winning_food',r.winning_food) end,
   'balance',coalesce(v_balance,0),'today_wins',v_today,'my_bets',coalesce(v_bets,'{}'::jsonb),'my_winning_amount',v_win);
end $$;
revoke all on function public.talkzy_lucky_elephant_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_get_state(uuid) to service_role;
