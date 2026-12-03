create or replace function public.talkzy_ruby_jackpot_get_daily_top_winners(p_limit integer default 30)
returns jsonb language plpgsql set search_path='' as $$
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('rank',q.rank,'user_id',q.user_id,
      'display_name',q.display_name,'talkzy_id',q.talkzy_id,'coins',q.coins) order by q.rank)
    from (
      select row_number() over(order by sum(l.amount) desc)::integer rank,
        l.user_id,coalesce(p.display_name,'Player') display_name,p.talkzy_id,
        sum(l.amount)::bigint coins
      from public.talkzy_coin_ledger l
      left join public.talkzy_profiles p on p.id=l.user_id
      where l.event_type='ruby_jackpot_win'
        and l.created_at >= (date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')
        and l.amount>0
      group by l.user_id,p.display_name,p.talkzy_id
      order by sum(l.amount) desc
      limit greatest(1,least(coalesce(p_limit,30),100))
    ) q
  ),'[]'::jsonb);
end $$;
revoke all on function public.talkzy_ruby_jackpot_get_daily_top_winners(integer) from public,anon,authenticated;
grant execute on function public.talkzy_ruby_jackpot_get_daily_top_winners(integer) to service_role;
