-- Royal 77: server-authoritative shared one-minute spin slots and real TALKZY wallet settlement.
-- Everyone who spins during the same 60-second slot receives the same reels and multiplier.
-- Each player's result is revealed only to that player after their authenticated spin request.

create table if not exists public.talkzy_royal77_slots (
  id uuid primary key default gen_random_uuid(),
  slot_key bigint not null unique,
  reels text[] not null check (cardinality(reels)=3),
  multiplier integer not null check (multiplier in (2,3,5,10)),
  result_ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_royal77_slots_created_idx
  on public.talkzy_royal77_slots(created_at desc);

create table if not exists public.talkzy_royal77_spins (
  id uuid primary key default gen_random_uuid(),
  spin_number bigint generated always as identity unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_id uuid not null references public.talkzy_royal77_slots(id),
  bet_amount bigint not null check (bet_amount >= 10 and bet_amount <= 50000 and bet_amount % 10 = 0),
  payout bigint not null default 0 check (payout >= 0),
  request_key text not null,
  created_at timestamptz not null default now(),
  constraint talkzy_royal77_spins_user_request_unique unique(user_id,request_key)
);
create index if not exists talkzy_royal77_spins_user_created_idx
  on public.talkzy_royal77_spins(user_id,created_at desc);
create index if not exists talkzy_royal77_spins_created_idx
  on public.talkzy_royal77_spins(created_at desc);

alter table public.talkzy_royal77_slots enable row level security;
alter table public.talkzy_royal77_spins enable row level security;
revoke all on public.talkzy_royal77_slots from public,anon,authenticated;
revoke all on public.talkzy_royal77_spins from public,anon,authenticated;
grant all on public.talkzy_royal77_slots to service_role;
grant all on public.talkzy_royal77_spins to service_role;

create or replace function public.talkzy_royal77_spin(
  p_user_id uuid,p_bet_amount bigint,p_request_key text
) returns jsonb
language plpgsql
set search_path=''
as $$
declare
  v_now timestamptz:=clock_timestamp();
  v_slot_key bigint;
  v_slot public.talkzy_royal77_slots;
  v_spin public.talkzy_royal77_spins;
  v_existing public.talkzy_royal77_spins;
  v_balance bigint;
  v_today bigint;
  v_symbols text[]:=array['777','77','7','BAR3','BAR2','BAR1','CHERRY'];
  v_reels text[];
  v_multiplier integer;
  v_payout bigint:=0;
  v_pay bigint;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  if p_bet_amount<10 or p_bet_amount>50000 or p_bet_amount%10<>0 then raise exception 'INVALID_BET_AMOUNT'; end if;
  if p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100 then raise exception 'INVALID_REQUEST_KEY'; end if;

  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0)
    on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;

  select * into v_existing from public.talkzy_royal77_spins
    where user_id=p_user_id and request_key=p_request_key;
  if found then
    select s.reels,s.multiplier into v_reels,v_multiplier
      from public.talkzy_royal77_slots s where s.id=v_existing.slot_id;
    select coalesce(sum(payout),0)::bigint into v_today from public.talkzy_royal77_spins
      where user_id=p_user_id and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
    return jsonb_build_object('accepted',true,'duplicate',true,'spin_id',v_existing.id,
      'spin_number',v_existing.spin_number,'slot_key',(select slot_key from public.talkzy_royal77_slots where id=v_existing.slot_id),
      'bet_amount',v_existing.bet_amount,'reels',to_jsonb(v_reels),'multiplier',v_multiplier,
      'payout',v_existing.payout,'balance',v_balance,'today_wins',v_today);
  end if;
  if v_balance<p_bet_amount then raise exception 'INSUFFICIENT_COINS'; end if;

  -- A one-minute UTC epoch bucket implements the demonstrated 3:00/3:01 rule.
  v_slot_key:=floor(extract(epoch from v_now)/60)::bigint;
  insert into public.talkzy_royal77_slots(slot_key,reels,multiplier)
    values(v_slot_key,array['777','77','7'],2)
    on conflict(slot_key) do nothing;
  select * into v_slot from public.talkzy_royal77_slots where slot_key=v_slot_key for update;

  -- The placeholder row is replaced once while locked. All concurrent users then
  -- read exactly the same immutable result for this slot.
  if v_slot.created_at >= v_now - interval '2 seconds'
     and not v_slot.result_ready then
    select array_agg(v_symbols[1+floor(random()*array_length(v_symbols,1))::integer] order by n)
      into v_reels from generate_series(1,3) g(n);
    v_multiplier:=(array[2,3,5,10])[1+floor(random()*4)::integer];
    update public.talkzy_royal77_slots set reels=v_reels,multiplier=v_multiplier,result_ready=true where id=v_slot.id
      returning * into v_slot;
  else
    v_reels:=v_slot.reels;
    v_multiplier:=v_slot.multiplier;
  end if;

  if v_reels[1]=v_reels[2] and v_reels[2]=v_reels[3] then
    v_pay:=case v_reels[1] when '777' then 50 when '77' then 25 when '7' then 15
      when 'BAR3' then 8 when 'BAR2' then 6 when 'BAR1' then 4 when 'CHERRY' then 2 else 0 end;
    v_payout:=p_bet_amount*v_pay*v_multiplier;
  end if;

  update public.talkzy_wallets set balance=balance-p_bet_amount,updated_at=v_now
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_royal77_spins(user_id,slot_id,bet_amount,payout,request_key)
    values(p_user_id,v_slot.id,p_bet_amount,v_payout,p_request_key) returning * into v_spin;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,-p_bet_amount,v_balance,'royal_77_bet',v_spin.id,'Royal 77 spin #'||v_spin.spin_number||' bet');
  if v_payout>0 then
    update public.talkzy_wallets set balance=balance+v_payout,updated_at=v_now
      where user_id=p_user_id returning balance into v_balance;
    insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
      values(p_user_id,v_payout,v_balance,'royal_77_win',v_spin.id,'Royal 77 spin #'||v_spin.spin_number||' payout');
  end if;
  select coalesce(sum(payout),0)::bigint into v_today from public.talkzy_royal77_spins
    where user_id=p_user_id and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  return jsonb_build_object('accepted',true,'duplicate',false,'spin_id',v_spin.id,
    'spin_number',v_spin.spin_number,'slot_key',v_slot_key,'bet_amount',p_bet_amount,
    'reels',to_jsonb(v_reels),'multiplier',v_multiplier,'payout',v_payout,
    'balance',v_balance,'today_wins',v_today);
end $$;

create or replace function public.talkzy_royal77_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare v_balance bigint; v_today bigint; v_wins jsonb;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  select coalesce(balance,0) into v_balance from public.talkzy_wallets where user_id=p_user_id;
  select coalesce(sum(payout),0)::bigint into v_today from public.talkzy_royal77_spins
    where user_id=p_user_id and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(jsonb_build_object('rank',q.rank,'user_id',q.user_id,
    'display_name',q.display_name,'talkzy_id',q.talkzy_id,'avatar_url',q.avatar_url,'coins',q.coins)
    order by q.rank),'[]'::jsonb) into v_wins
  from (select totals.user_id,p.display_name,p.talkzy_id,p.avatar_url,totals.coins,
    row_number() over(order by totals.coins desc,totals.user_id)::integer rank
    from (select user_id,sum(payout)::bigint coins from public.talkzy_royal77_spins
      where payout>0 and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata')
      group by user_id) totals join public.talkzy_profiles p on p.id=totals.user_id
    order by totals.coins desc,totals.user_id limit 30) q;
  return jsonb_build_object('balance',coalesce(v_balance,0),'today_wins',coalesce(v_today,0),'top_winners',v_wins);
end $$;

create or replace function public.talkzy_royal77_get_history(p_user_id uuid,p_limit integer default 50,p_offset integer default 0)
returns jsonb language plpgsql set search_path='' as $$
declare v_history jsonb;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  select coalesce(jsonb_agg(row_data order by created_at desc),'[]'::jsonb) into v_history
  from (select s.created_at,jsonb_build_object('id',s.id,'spin_number',s.spin_number,
    'bet',s.bet_amount,'win',s.payout,'reels',to_jsonb(slot.reels),'multiplier',slot.multiplier,
    'slot_key',slot.slot_key,'created_at',s.created_at)
    row_data from public.talkzy_royal77_spins s join public.talkzy_royal77_slots slot on slot.id=s.slot_id
    where s.user_id=p_user_id order by s.created_at desc,s.spin_number desc
    limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(coalesce(p_offset,0),0)) h;
  return v_history;
end $$;

revoke all on function public.talkzy_royal77_spin(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.talkzy_royal77_get_state(uuid) from public,anon,authenticated;
revoke all on function public.talkzy_royal77_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_royal77_spin(uuid,bigint,text) to service_role;
grant execute on function public.talkzy_royal77_get_state(uuid) to service_role;
grant execute on function public.talkzy_royal77_get_history(uuid,integer,integer) to service_role;
