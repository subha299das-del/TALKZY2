create or replace function public.talkzy_ruby_jackpot_get_history(
  p_user_id uuid,
  p_limit integer default 30,
  p_offset integer default 0
)
returns jsonb
language plpgsql
set search_path to ''
as $function$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then
    raise exception 'USER_REQUIRED';
  end if;

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'round', q.daily_round_number,
        'result', q.winning_symbol,
        'bet', q.bet,
        'win', q.win,
        'bets', q.bets,
        'created_at', q.created_at
      )
      order by q.round_number desc
    )
    from (
      select
        r.id,
        r.round_number,
        r.daily_round_number,
        r.winning_symbol,
        coalesce((
          select sum(b.amount)
          from public.talkzy_ruby_jackpot_bets b
          where b.round_id = r.id and b.user_id = p_user_id
        ), 0)::bigint as bet,
        coalesce((
          select sum(b.amount * case b.symbol when '77' then 7 else 2 end)
          from public.talkzy_ruby_jackpot_bets b
          where b.round_id = r.id
            and b.user_id = p_user_id
            and b.symbol = r.winning_symbol
        ), 0)::bigint as win,
        coalesce((
          select jsonb_agg(jsonb_build_object('symbol', d.symbol, 'amount', d.amount) order by d.symbol)
          from (
            select b.symbol, sum(b.amount)::bigint as amount
            from public.talkzy_ruby_jackpot_bets b
            where b.round_id = r.id and b.user_id = p_user_id
            group by b.symbol
          ) d
        ), '[]'::jsonb) as bets,
        r.started_at as created_at
      from public.talkzy_ruby_jackpot_rounds r
      where r.phase in ('result', 'completed')
        and exists (
          select 1
          from public.talkzy_ruby_jackpot_bets mine
          where mine.round_id = r.id and mine.user_id = p_user_id
        )
      order by r.round_number desc
      limit greatest(1, least(coalesce(p_limit, 30), 100))
      offset greatest(0, coalesce(p_offset, 0))
    ) q
  ), '[]'::jsonb);
end
$function$;
