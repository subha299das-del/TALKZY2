-- 3 Patti shared automatic game engine.
-- 30s betting + 2.5s reveal delay + 0.9s winner highlight + 5s result = 38.4s.
create table if not exists public.talkzy_three_patti_rounds (
  id uuid primary key default gen_random_uuid(),
  game_day date not null,
  daily_round_number integer not null check (daily_round_number >= 1),
  started_at timestamptz not null,
  phase text not null check (phase in ('betting','revealing','highlight','result','completed')),
  winning_seat text check (winning_seat in ('A','B','C')),
  hands jsonb,
  payout_settled boolean not null default false,
  created_at timestamptz not null default now(),
  unique(game_day,daily_round_number)
);
create table if not exists public.talkzy_three_patti_bets (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_three_patti_rounds(id),
  user_id uuid not null references auth.users(id),
  seat text not null check (seat in ('A','B','C')),
  amount bigint not null check (amount in (100,1000,10000,50000,100000)),
  request_key text not null,
  created_at timestamptz not null default now(),
  unique(user_id,request_key)
);
create index if not exists talkzy_three_patti_bets_round_idx
  on public.talkzy_three_patti_bets(round_id,seat,user_id);
create table if not exists public.talkzy_three_patti_presence (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_seen_at timestamptz not null default now()
);
alter table public.talkzy_three_patti_rounds enable row level security;
alter table public.talkzy_three_patti_bets enable row level security;
alter table public.talkzy_three_patti_presence enable row level security;
revoke all on public.talkzy_three_patti_rounds,public.talkzy_three_patti_bets,public.talkzy_three_patti_presence from public,anon,authenticated;
grant all on public.talkzy_three_patti_rounds,public.talkzy_three_patti_bets,public.talkzy_three_patti_presence to service_role;

create or replace function public.talkzy_three_patti_hand_score(p_hand jsonb)
returns numeric[] language plpgsql immutable set search_path='' as $$
declare
  v_ranks integer[];
  v_suits integer[];
  v_distinct integer;
  v_flush boolean;
  v_straight boolean;
  v_high integer;
  v_pair integer;
  v_trip integer;
  v_kicker integer;
begin
  select array_agg((card->>'rank')::integer order by (card->>'rank')::integer desc),
         array_agg((card->>'suit')::integer order by (card->>'rank')::integer desc)
    into v_ranks,v_suits from jsonb_array_elements(p_hand) card;
  if coalesce(array_length(v_ranks,1),0)<>3 then raise exception 'INVALID_HAND'; end if;
  select count(distinct x) into v_distinct from unnest(v_ranks) x;
  v_flush := v_suits[1]=v_suits[2] and v_suits[2]=v_suits[3];
  v_straight := v_distinct=3 and (v_ranks[1]-v_ranks[3]=2 or v_ranks=ARRAY[14,3,2]);
  v_high := case when v_ranks=ARRAY[14,3,2] then 3 else v_ranks[1] end;
  if v_distinct=1 then return ARRAY[6,v_ranks[1]]::numeric[]; end if;
  if v_straight and v_flush then return ARRAY[5,v_high]::numeric[]; end if;
  if v_straight then return ARRAY[4,v_high]::numeric[]; end if;
  if v_flush then return ARRAY[3,v_ranks[1],v_ranks[2],v_ranks[3]]::numeric[]; end if;
  if v_ranks[1]=v_ranks[2] then v_pair:=v_ranks[1];v_kicker:=v_ranks[3];
  elsif v_ranks[2]=v_ranks[3] then v_pair:=v_ranks[2];v_kicker:=v_ranks[1];
  else v_pair:=null; end if;
  if v_pair is not null then return ARRAY[2,v_pair,v_kicker]::numeric[]; end if;
  return ARRAY[1,v_ranks[1],v_ranks[2],v_ranks[3]]::numeric[];
end $$;
revoke all on function public.talkzy_three_patti_hand_score(jsonb) from public,anon,authenticated;
grant execute on function public.talkzy_three_patti_hand_score(jsonb) to service_role;

create or replace function public.talkzy_three_patti_advance(p_user_id uuid default null)
returns jsonb language plpgsql set search_path='' as $$
declare
  v_now timestamptz:=clock_timestamp();
  v_day date;
  v_midnight timestamptz;
  v_no integer;
  v_start timestamptz;
  v_elapsed numeric;
  r public.talkzy_three_patti_rounds;
  v_hands jsonb;
  v_winner text;
  b record;
  v_balance bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  v_day := (v_now at time zone 'Asia/Kolkata')::date;
  v_midnight := v_day::timestamp at time zone 'Asia/Kolkata';
  v_elapsed := greatest(0,extract(epoch from (v_now-v_midnight)));
  v_no := floor(v_elapsed/38.4)::integer+1;
  v_start := v_midnight + ((v_no-1)*interval '38.4 seconds');
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_three_patti_daily_clock'));
  select * into r from public.talkzy_three_patti_rounds
   where game_day=v_day and daily_round_number=v_no for update;
  if not found then
    insert into public.talkzy_three_patti_rounds(game_day,daily_round_number,started_at,phase)
    values(v_day,v_no,v_start,'betting') returning * into r;
  end if;

  v_elapsed := greatest(0,extract(epoch from (v_now-r.started_at)));
  if v_elapsed>=30 and r.phase='betting' then
    update public.talkzy_three_patti_rounds set phase='revealing' where id=r.id returning * into r;
  end if;
  if v_elapsed>=32.5 and r.phase='revealing' then
    with shuffled as (
      select row_number() over(order by gen_random_uuid()) as pos, rank, suit
      from generate_series(2,14) as ranks(rank)
      cross join generate_series(1,4) as suits(suit)
    ), dealt as (
      select case when pos<=3 then 'A' when pos<=6 then 'B' else 'C' end as seat,
        (pos-1)%3 as card_pos, jsonb_build_object('rank',rank,'suit',suit) as card
      from shuffled where pos<=9
    ), hands as (
      select seat,jsonb_agg(card order by card_pos) as hand from dealt group by seat
    ), scored as (
      select seat,hand,public.talkzy_three_patti_hand_score(hand) as score from hands
    )
    select jsonb_object_agg(seat,hand),(array_agg(seat order by score desc,seat))[1]
      into v_hands,v_winner from scored;
    update public.talkzy_three_patti_rounds set phase='highlight',hands=v_hands,winning_seat=v_winner
      where id=r.id returning * into r;
  end if;
  if v_elapsed>=33.4 and r.phase='highlight' then
    update public.talkzy_three_patti_rounds set phase='result' where id=r.id returning * into r;
  end if;
  if v_elapsed>=38.4 and r.phase='result' then
    if not r.payout_settled then
      for b in select user_id,sum(amount)::bigint stake
        from public.talkzy_three_patti_bets
        where round_id=r.id and seat=r.winning_seat group by user_id
      loop
        insert into public.talkzy_wallets(user_id,balance) values(b.user_id,0)
          on conflict(user_id) do nothing;
        update public.talkzy_wallets set balance=balance+(b.stake*29/10),updated_at=v_now
          where user_id=b.user_id returning balance into v_balance;
        insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
          values(b.user_id,b.stake*29/10,v_balance,'three_patti_win',r.id,'3 Patti winning payout at 2.9x');
      end loop;
      update public.talkzy_three_patti_rounds set payout_settled=true,phase='completed' where id=r.id returning * into r;
    end if;
    v_no:=v_no+1;
    v_start:=v_midnight+((v_no-1)*interval '38.4 seconds');
    insert into public.talkzy_three_patti_rounds(game_day,daily_round_number,started_at,phase)
      values(v_day,v_no,v_start,'betting')
      on conflict(game_day,daily_round_number) do nothing;
    select * into r from public.talkzy_three_patti_rounds where game_day=v_day and daily_round_number=v_no;
  end if;
  if p_user_id is not null then
    insert into public.talkzy_three_patti_presence(user_id,last_seen_at) values(p_user_id,v_now)
      on conflict(user_id) do update set last_seen_at=excluded.last_seen_at;
  end if;
  return jsonb_build_object('round_id',r.id,'daily_round_number',r.daily_round_number,
    'game_day',r.game_day,'phase',r.phase,'started_at',r.started_at,
    'bet_closes_at',r.started_at+interval '30 seconds',
    'hands',r.hands,'winning_seat',r.winning_seat,'payout_multiplier',2.9);
end $$;
revoke all on function public.talkzy_three_patti_advance(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_three_patti_advance(uuid) to service_role;

create or replace function public.talkzy_three_patti_place_bet(
  p_user_id uuid,p_seat text,p_amount bigint,p_request_key text
) returns jsonb language plpgsql set search_path='' as $$
declare r public.talkzy_three_patti_rounds; v_balance bigint; prior public.talkzy_three_patti_bets;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  if p_user_id is null or p_seat not in ('A','B','C') or p_amount not in (100,1000,10000,50000,100000)
    or p_request_key is null or length(p_request_key)<12 or length(p_request_key)>120 then raise exception 'INVALID_BET'; end if;
  select * into prior from public.talkzy_three_patti_bets where user_id=p_user_id and request_key=p_request_key;
  if found then
    select balance into v_balance from public.talkzy_wallets where user_id=p_user_id;
    return jsonb_build_object('accepted',true,'duplicate',true,'balance',coalesce(v_balance,0));
  end if;
  perform public.talkzy_three_patti_advance(p_user_id);
  select * into r from public.talkzy_three_patti_rounds where phase='betting'
    order by game_day desc,daily_round_number desc limit 1 for update;
  if not found or clock_timestamp()>=r.started_at+interval '30 seconds' then raise exception 'BETTING_CLOSED'; end if;
  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;
  if v_balance<p_amount then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance=balance-p_amount,updated_at=clock_timestamp()
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_three_patti_bets(round_id,user_id,seat,amount,request_key)
    values(r.id,p_user_id,p_seat,p_amount,p_request_key);
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,-p_amount,v_balance,'three_patti_bet',r.id,'3 Patti bet on seat '||p_seat);
  return jsonb_build_object('accepted',true,'balance',v_balance,'round_id',r.id);
end $$;
revoke all on function public.talkzy_three_patti_place_bet(uuid,text,bigint,text) from public,anon,authenticated;
grant execute on function public.talkzy_three_patti_place_bet(uuid,text,bigint,text) to service_role;
