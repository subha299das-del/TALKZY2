-- Room Coins percentage tier is determined by permanent lifetime Room Trophy.
-- Weekly gift volume is used only for the weekly earning cap/target calculation.
create or replace function public.talkzy_room_coin_accrue_gift()
returns trigger language plpgsql security invoker set search_path=public,pg_temp as $$
declare
  v_week_start date;
  v_week_total bigint;
  v_lifetime_trophy bigint;
  v_ratio numeric(5,4);
  v_limit bigint;
  v_target bigint;
  v_previous bigint;
  v_delta bigint;
  v_balance bigint;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;

  v_week_start := date_trunc('week', (new.created_at at time zone 'Etc/GMT-3'))::date;

  insert into public.talkzy_room_coin_accounts(room_id)
  values(new.room_id) on conflict(room_id) do nothing;

  -- Serialize gift processing for this room.
  perform 1 from public.talkzy_room_coin_accounts
    where room_id=new.room_id for update;

  -- Weekly amount controls only the weekly cap calculation.
  select coalesce(sum(total_coins),0)::bigint into v_week_total
  from public.talkzy_room_gift_transactions
  where room_id=new.room_id
    and created_at >= (v_week_start::timestamp at time zone 'Etc/GMT-3')
    and created_at < ((v_week_start+7)::timestamp at time zone 'Etc/GMT-3');

  -- Permanent lifetime gifts inside this room determine the percentage tier.
  select coalesce(sum(total_coins),0)::bigint into v_lifetime_trophy
  from public.talkzy_room_gift_transactions
  where room_id=new.room_id;

  select reward_ratio, weekly_limit into v_ratio, v_limit
  from public.talkzy_room_coin_rules
  where trophy_min <= v_lifetime_trophy
  order by trophy_min desc limit 1;

  if v_ratio is null then
    v_ratio:=0.05;
    v_limit:=12000000;
  end if;

  v_target := least(floor(v_week_total * v_ratio)::bigint, v_limit);

  insert into public.talkzy_room_coin_weekly(room_id,week_start,room_trophy,reward_coins,paid_coins)
  values(new.room_id,v_week_start,0,0,0)
  on conflict(room_id,week_start) do nothing;

  select reward_coins into v_previous
  from public.talkzy_room_coin_weekly
  where room_id=new.room_id and week_start=v_week_start
  for update;

  v_delta := greatest(0, v_target - coalesce(v_previous,0));

  update public.talkzy_room_coin_weekly
  set room_trophy=v_week_total,
      reward_coins=greatest(reward_coins,v_target)
  where room_id=new.room_id and week_start=v_week_start;

  if v_delta > 0 then
    update public.talkzy_room_coin_accounts
    set balance=balance+v_delta,
        lifetime_earned=lifetime_earned+v_delta,
        updated_at=now()
    where room_id=new.room_id
    returning balance into v_balance;

    insert into public.talkzy_room_coin_account_transactions
      (room_id,gift_transaction_id,actor_id,event_type,amount,balance_after,note)
    values
      (new.room_id,new.id,new.sender_id,'gift_accrual',v_delta,v_balance,
       'Room Coins percentage based on lifetime Room Trophy tier');
  end if;

  return new;
end $$;

revoke all on function public.talkzy_room_coin_accrue_gift() from public, anon, authenticated;
