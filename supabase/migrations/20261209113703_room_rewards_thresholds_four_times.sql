-- Raise Room Rewards trophy tiers and registration minimum by 4x.
update public.talkzy_room_support_reward_rules set trophy_min=trophy_min+100000000000;
update public.talkzy_room_support_reward_rules set trophy_min=(trophy_min-100000000000)*4;

create or replace function public.talkzy_room_support_distribute()
returns integer language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  v_this_week date:=date_trunc('week',(now() at time zone 'Etc/GMT-3'))::date;
  v_week date:=v_this_week-7;
  r record; c record; v_trophy bigint; v_rule public.talkzy_room_support_reward_rules;
  v_admin_count integer; v_admin_reward bigint; v_owner_balance bigint; v_admin_balance bigint;
  v_owner_id uuid; v_paid integer:=0;
begin
  for r in select distinct room_id from public.talkzy_room_support_candidates where active=true loop
    select coalesce(sum(total_coins),0) into v_trophy from public.talkzy_room_gift_transactions
      where room_id=r.room_id and created_at >= (v_week::timestamp at time zone 'Etc/GMT-3')
        and created_at < ((v_week+7)::timestamp at time zone 'Etc/GMT-3');
    insert into public.talkzy_room_support_weeks(room_id,week_start,trophy_total)
      values(r.room_id,v_week,v_trophy) on conflict(room_id,week_start) do update set trophy_total=excluded.trophy_total;
    if v_trophy<800000 then continue; end if;
    select * into v_rule from public.talkzy_room_support_reward_rules where trophy_min<=v_trophy order by trophy_min desc limit 1;
    if not found then continue; end if;
    if exists(select 1 from public.talkzy_room_support_weeks where room_id=r.room_id and week_start=v_week and distributed_at is not null) then continue; end if;
    select count(*) into v_admin_count from public.talkzy_room_support_candidates where room_id=r.room_id and active=true and candidate_role='admin';
    select owner_id into v_owner_id from public.talkzy_rooms where id=r.room_id and status='active';
    if v_owner_id is not null then
      insert into public.talkzy_wallets(user_id,balance) values(v_owner_id,0) on conflict(user_id) do nothing;
      update public.talkzy_wallets set balance=balance+v_rule.owner_reward,updated_at=now() where user_id=v_owner_id returning balance into v_owner_balance;
      insert into public.talkzy_room_support_payouts(room_id,week_start,user_id,payout_role,amount) values(r.room_id,v_week,v_owner_id,'owner',v_rule.owner_reward) on conflict do nothing;
      insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note) values(v_owner_id,v_rule.owner_reward,v_owner_balance,'room_support_owner_reward',null,'Weekly Room Support owner reward');
      v_paid:=v_paid+1;
    end if;
    if v_admin_count>0 then
      if v_admin_count<v_rule.suggested_admin_min then v_admin_reward:=floor(v_rule.admin_total::numeric/v_rule.suggested_admin_min)::bigint;
      else v_admin_reward:=floor(v_rule.admin_total::numeric/v_admin_count)::bigint; end if;
      for c in select user_id from public.talkzy_room_support_candidates where room_id=r.room_id and active=true and candidate_role='admin' order by registered_at limit 20 loop
        insert into public.talkzy_wallets(user_id,balance) values(c.user_id,0) on conflict(user_id) do nothing;
        update public.talkzy_wallets set balance=balance+v_admin_reward,updated_at=now() where user_id=c.user_id returning balance into v_admin_balance;
        insert into public.talkzy_room_support_payouts(room_id,week_start,user_id,payout_role,amount) values(r.room_id,v_week,c.user_id,'admin',v_admin_reward) on conflict do nothing;
        insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note) values(c.user_id,v_admin_reward,v_admin_balance,'room_support_admin_reward',null,'Weekly Room Support admin reward');
        v_paid:=v_paid+1;
      end loop;
    end if;
    update public.talkzy_room_support_weeks set distributed_at=now() where room_id=r.room_id and week_start=v_week;
  end loop;
  return v_paid;
end $$;
revoke all on function public.talkzy_room_support_distribute() from public,anon,authenticated;
grant execute on function public.talkzy_room_support_distribute() to service_role;