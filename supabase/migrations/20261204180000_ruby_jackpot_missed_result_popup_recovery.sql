create or replace function public.talkzy_ruby_jackpot_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare
  r public.talkzy_ruby_jackpot_rounds;
  lr public.talkzy_ruby_jackpot_rounds;
  v_balance bigint;
  v_today bigint;
  v_bets jsonb;
  v_recent jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;

  select * into r from public.talkzy_ruby_jackpot_rounds
    where phase<>'completed' order by round_number desc limit 1;
  select * into lr from public.talkzy_ruby_jackpot_rounds
    where phase in ('result','completed') order by round_number desc limit 1;

  select coalesce(balance,0) into v_balance
    from public.talkzy_wallets where user_id=p_user_id;
  select coalesce(jsonb_object_agg(symbol,total),'{}'::jsonb) into v_bets
    from (
      select symbol,sum(amount)::bigint total
      from public.talkzy_ruby_jackpot_bets
      where round_id=r.id and user_id=p_user_id group by symbol
    ) b;
  select coalesce(sum(amount),0)::bigint into v_today
    from public.talkzy_coin_ledger
    where user_id=p_user_id and event_type='ruby_jackpot_win'
      and created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(symbol order by round_number desc),'[]'::jsonb) into v_recent
    from (
      select round_number,winning_symbol symbol
      from public.talkzy_ruby_jackpot_rounds
      where phase in ('result','completed')
      order by round_number desc limit 8
    ) q;

  return jsonb_build_object(
    'round',case when r.id is null then null else jsonb_build_object(
      'id',r.id,'number',r.round_number,'daily_round_number',r.daily_round_number,'phase',r.phase,
      'started_at',r.started_at,'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,
      'result_ends_at',r.result_ends_at,
      'winning_symbol',case when r.phase in ('drawing','result','completed') then r.winning_symbol else null end
    ) end,
    'latest_result',case when lr.id is null then null else jsonb_build_object(
      'id',lr.id,'daily_round_number',lr.daily_round_number,
      'winning_symbol',lr.winning_symbol,'result_ends_at',lr.result_ends_at
    ) end,
    'balance',coalesce(v_balance,0),'today_wins',v_today,
    'my_bets',coalesce(v_bets,'{}'::jsonb),
    'recent_results',coalesce(v_recent,'[]'::jsonb)
  );
end $$;
revoke all on function public.talkzy_ruby_jackpot_get_state(uuid) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_get_state(uuid) to service_role;