create or replace function public.talkzy_ruby_jackpot_get_round_winners(
  p_round_id uuid,
  p_user_id uuid
) returns jsonb
language plpgsql
security invoker
set search_path=''
as $$
declare
  v_symbol text;
  v_my_win bigint := 0;
  v_winners jsonb := '[]'::jsonb;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_round_id is null or p_user_id is null then
    raise exception 'ROUND_AND_USER_REQUIRED';
  end if;
  select winning_symbol into v_symbol
  from public.talkzy_ruby_jackpot_rounds where id = p_round_id;
  if v_symbol is null then
    return jsonb_build_object('my_win',0,'winners','[]'::jsonb);
  end if;
  select coalesce(sum(b.amount * case b.symbol when '77' then 7 else 2 end),0)::bigint
    into v_my_win
  from public.talkzy_ruby_jackpot_bets b
  where b.round_id=p_round_id and b.user_id=p_user_id and b.symbol=v_symbol;
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank',q.rank,'user_id',q.user_id,'display_name',q.display_name,
    'avatar_url',q.avatar_url,'coins',q.coins
  ) order by q.rank),'[]'::jsonb)
  into v_winners
  from (
    select row_number() over(order by sum(b.amount * case b.symbol when '77' then 7 else 2 end) desc, b.user_id)::integer as rank,
      b.user_id,coalesce(p.display_name,'Player') as display_name,p.avatar_url,
      sum(b.amount * case b.symbol when '77' then 7 else 2 end)::bigint as coins
    from public.talkzy_ruby_jackpot_bets b
    left join public.talkzy_profiles p on p.id=b.user_id
    where b.round_id=p_round_id and b.symbol=v_symbol
    group by b.user_id,p.display_name,p.avatar_url
    having sum(b.amount * case b.symbol when '77' then 7 else 2 end)>0
    order by sum(b.amount * case b.symbol when '77' then 7 else 2 end) desc,b.user_id
    limit 3
  ) q;
  return jsonb_build_object('my_win',v_my_win,'winners',v_winners,'winning_symbol',v_symbol);
end;
$$;
revoke all on function public.talkzy_ruby_jackpot_get_round_winners(uuid,uuid) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_get_round_winners(uuid,uuid) to service_role;
