-- Crash Rocket only: let the configured single test account place bets without
-- requiring the full 30x production reserve. This is strictly gated by the
-- existing single_user_test_mode + test_user_id settings; all other users
-- continue to require the full Founder reserve. Disable test mode after testing.
create or replace function public.talkzy_crash_rocket_place_bet(
  p_user_id uuid,
  p_amount bigint,
  p_request_key text
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  r public.talkzy_crash_rocket_rounds;
  v_transfer jsonb;
  v_bet public.talkzy_crash_rocket_bets;
  v_total bigint;
  v_founder_balance bigint;
  v_is_authorized_test_user boolean;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null or p_amount not in (1000,10000,100000,500000,1000000)
     or p_request_key is null or length(p_request_key)<12 or length(p_request_key)>120 then
    raise exception 'INVALID_BET';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_crash_rocket_global_round_bets'));
  perform 1 from public.talkzy_crash_rocket_settings where singleton=true for update;

  select coalesce(single_user_test_mode,false) and test_user_id=p_user_id
    into v_is_authorized_test_user
    from public.talkzy_crash_rocket_settings where singleton=true;

  if coalesce((select single_user_test_mode from public.talkzy_crash_rocket_settings where singleton=true),false) then
    update public.talkzy_crash_rocket_settings
      set test_user_id=coalesce(test_user_id,p_user_id)
      where singleton=true;
    select coalesce(single_user_test_mode,false) and test_user_id=p_user_id
      into v_is_authorized_test_user
      from public.talkzy_crash_rocket_settings where singleton=true;
    if not v_is_authorized_test_user then raise exception 'SINGLE_USER_TEST_ONLY'; end if;
  end if;

  select * into v_bet from public.talkzy_crash_rocket_bets where request_key=p_request_key;
  if found then
    if v_bet.user_id<>p_user_id or v_bet.amount<>p_amount then raise exception 'IDEMPOTENCY_KEY_REUSED'; end if;
    select coalesce(sum(amount),0)::bigint into v_total from public.talkzy_crash_rocket_bets
      where round_id=v_bet.round_id and user_id=p_user_id;
    return jsonb_build_object('accepted',true,'duplicate',true,'round_id',v_bet.round_id,'bet_total',v_total);
  end if;

  select * into r from public.talkzy_crash_rocket_rounds
    where phase='betting' and started_at<=clock_timestamp() and betting_closes_at>clock_timestamp()
    order by round_number desc limit 1 for update;
  if not found then raise exception 'BETTING_CLOSED'; end if;

  v_transfer:=public.talkzy_crash_rocket_transfer(p_user_id,'bet_to_founder',p_amount,p_request_key);
  select balance into v_founder_balance from public.talkzy_founder_wallet
    where account_key='founder' for update;
  select coalesce(sum(amount),0)::bigint into v_total from public.talkzy_crash_rocket_bets where round_id=r.id;

  -- Test mode bypass is limited to the one configured test user and this game.
  -- Production users still need enough Founder reserve for every active bet at 30x.
  if not coalesce(v_is_authorized_test_user,false) and v_founder_balance < (v_total+p_amount)*30 then
    raise exception 'FOUNDER_RESERVE_REQUIRED';
  end if;

  insert into public.talkzy_crash_rocket_bets(round_id,user_id,amount,transfer_id,request_key)
    values(r.id,p_user_id,p_amount,(v_transfer->>'transfer_id')::uuid,p_request_key) returning * into v_bet;
  select coalesce(sum(amount),0)::bigint into v_total from public.talkzy_crash_rocket_bets
    where round_id=r.id and user_id=p_user_id;
  return jsonb_build_object('accepted',true,'duplicate',false,'round_id',r.id,'bet_total',v_total,
    'user_balance',v_transfer->'user_balance','founder_balance',v_transfer->'founder_balance');
end
$function$;