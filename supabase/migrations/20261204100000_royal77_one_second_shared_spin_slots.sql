-- Royal 77: same-second shared spins, matching the agreed Divine Jackpot interaction model.
-- Players choose a bet and press Spin at any time. There is no visible countdown.
-- All authenticated spins within the same UTC second share one server-generated result.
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

  -- A one-second UTC epoch bucket implements the agreed same-second result rule.
  v_slot_key:=floor(extract(epoch from v_now))::bigint;
  insert into public.talkzy_royal77_slots(slot_key,reels,multiplier)
    values(v_slot_key,array['777','77','7'],2)
    on conflict(slot_key) do nothing;
  select * into v_slot from public.talkzy_royal77_slots where slot_key=v_slot_key for update;

  -- The row lock serializes first generation. The first spin in this second
  -- creates the result; every other spin in the same second reads that same result.
  if not v_slot.result_ready then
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


