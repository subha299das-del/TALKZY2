-- Divine Jackpot: one global, immutable 30-symbol result per UTC second.
create table if not exists public.talkzy_divine_jackpot_slots (
  id uuid primary key default gen_random_uuid(),
  slot_key bigint not null unique,
  reels smallint[] not null check(cardinality(reels)=30 and reels <@ array[0,1,2,3,4,5,6,7]::smallint[]),
  result_ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_divine_jackpot_slots_created_idx
  on public.talkzy_divine_jackpot_slots(created_at desc);
alter table public.talkzy_divine_jackpot_slots enable row level security;
revoke all on public.talkzy_divine_jackpot_slots from public,anon,authenticated;
grant all on public.talkzy_divine_jackpot_slots to service_role;

create or replace function public.talkzy_divine_jackpot_spin(
  p_user_id uuid,
  p_bet_amount bigint,
  p_request_key text
) returns jsonb
language plpgsql
set search_path=''
as $$
declare
  v_balance bigint;
  v_today_wins bigint;
  v_existing public.talkzy_divine_jackpot_spins;
  v_spin public.talkzy_divine_jackpot_spins;
  v_reels smallint[];
  v_lines jsonb := '[]'::jsonb;
  v_total_payout bigint := 0;
  v_line_payout bigint;
  v_multiplier integer;
  v_symbol integer;
  v_count integer;
  v_row integer;
  v_col integer;
  v_offset integer;
  v_slot_key bigint;
  v_slot public.talkzy_divine_jackpot_slots;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  if p_bet_amount not in (50,100,250,500,1000) then raise exception 'INVALID_BET_AMOUNT'; end if;
  if p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100 then
    raise exception 'INVALID_REQUEST_KEY';
  end if;

  insert into public.talkzy_wallets(user_id,balance)
    values(p_user_id,0) on conflict(user_id) do nothing;
  select balance into v_balance
    from public.talkzy_wallets where user_id=p_user_id for update;

  -- A repeated request returns the original result and never charges twice.
  select * into v_existing
    from public.talkzy_divine_jackpot_spins
    where user_id=p_user_id and request_key=p_request_key;
  if found then
    select coalesce(sum(payout),0)::bigint into v_today_wins
      from public.talkzy_divine_jackpot_spins
      where user_id=p_user_id
        and created_at >= ((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
    return jsonb_build_object(
      'accepted',true,'duplicate',true,'spin_id',v_existing.id,
      'spin_number',v_existing.spin_number,'bet_amount',v_existing.bet_amount,
      'reels',to_jsonb(v_existing.reels),'winning_lines',v_existing.winning_lines,
      'payout',v_existing.payout,'balance',v_balance,'today_wins',v_today_wins
    );
  end if;

  if v_balance < p_bet_amount then raise exception 'INSUFFICIENT_COINS'; end if;

  -- Read the immutable result generated for the exact second this spin is accepted.
  v_slot_key:=floor(extract(epoch from clock_timestamp()))::bigint;
  select * into v_slot from public.talkzy_divine_jackpot_slots
    where slot_key=v_slot_key for update;
  if not found then
    -- Safety fallback for a delayed scheduler tick; concurrent inserts still share one result.
    select array_agg(
      (pg_catalog.get_byte(pg_catalog.uuid_send(pg_catalog.gen_random_uuid()),0) % 8)::smallint
      order by n
    ) into v_reels
    from generate_series(1,30) as g(n);
    insert into public.talkzy_divine_jackpot_slots(slot_key,reels,result_ready,created_at)
      values(v_slot_key,v_reels,true,to_timestamp(v_slot_key))
      on conflict(slot_key) do nothing;
    select * into v_slot from public.talkzy_divine_jackpot_slots
      where slot_key=v_slot_key for update;
  end if;
  v_reels:=v_slot.reels;

  -- Preserve the existing 5-row x 6-column horizontal matching and multiplier rules.
  -- Symbols: Crown 12x, Phoenix 10x, Dragon 9x, Time Relic 8x,
  -- Treasure 7x, God's Eye 6x, Lion 5x, Portal 4x.
  for v_row in 0..4 loop
    v_col := 0;
    while v_col < 6 loop
      v_offset := (v_row * 6) + v_col + 1;
      v_symbol := v_reels[v_offset]::integer;
      v_count := 1;
      while (v_col + v_count) < 6
        and v_reels[v_offset + v_count] = v_symbol::smallint
      loop
        v_count := v_count + 1;
      end loop;

      if v_count >= 3 then
        v_multiplier := (array[12,10,9,8,7,6,5,4])[v_symbol + 1];
        v_line_payout := p_bet_amount * v_multiplier * (v_count - 2);
        v_total_payout := v_total_payout + v_line_payout;
        v_lines := v_lines || jsonb_build_array(jsonb_build_object(
          'row',v_row,'start_col',v_col,'end_col',v_col + v_count - 1,
          'symbol',v_symbol,'count',v_count,'multiplier',v_multiplier,
          'payout',v_line_payout
        ));
        v_col := v_col + v_count;
      else
        v_col := v_col + 1;
      end if;
    end loop;
  end loop;

  update public.talkzy_wallets
    set balance=balance-p_bet_amount, updated_at=now()
    where user_id=p_user_id returning balance into v_balance;

  insert into public.talkzy_divine_jackpot_spins(
    user_id,bet_amount,reels,winning_lines,payout,request_key
  ) values (
    p_user_id,p_bet_amount,v_reels,v_lines,v_total_payout,p_request_key
  ) returning * into v_spin;

  insert into public.talkzy_coin_ledger(
    user_id,amount,balance_after,event_type,reference_id,note
  ) values (
    p_user_id,-p_bet_amount,v_balance,'divine_jackpot_bet',v_spin.id,
    'Divine Jackpot spin #'||v_spin.spin_number||' bet'
  );

  -- The payout is credited as the full return amount, matching Fruit Crown's
  -- shared-wallet settlement rule; the stake is not refunded a second time.
  if v_total_payout > 0 then
    update public.talkzy_wallets
      set balance=balance+v_total_payout,updated_at=now()
      where user_id=p_user_id returning balance into v_balance;
    insert into public.talkzy_coin_ledger(
      user_id,amount,balance_after,event_type,reference_id,note
    ) values (
      p_user_id,v_total_payout,v_balance,'divine_jackpot_win',v_spin.id,
      'Divine Jackpot spin #'||v_spin.spin_number||' payout'
    );
  end if;

  select coalesce(sum(payout),0)::bigint into v_today_wins
    from public.talkzy_divine_jackpot_spins
    where user_id=p_user_id
      and created_at >= ((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');

  return jsonb_build_object(
    'accepted',true,'duplicate',false,'spin_id',v_spin.id,
    'spin_number',v_spin.spin_number,'bet_amount',v_spin.bet_amount,
    'reels',to_jsonb(v_spin.reels),'winning_lines',v_spin.winning_lines,
    'payout',v_spin.payout,'balance',v_balance,'today_wins',v_today_wins
  );
end;
$$;


-- Continuous global generator, independent of the Render app server lifecycle.
create or replace function public.talkzy_divine_jackpot_generate_second(p_slot_key bigint)
returns void
language plpgsql
set search_path=''
as $$
declare
  v_reels smallint[];
begin
  if p_slot_key is null or p_slot_key<0 then raise exception 'INVALID_SLOT_KEY'; end if;
  select array_agg(
    (pg_catalog.get_byte(pg_catalog.uuid_send(pg_catalog.gen_random_uuid()),0) % 8)::smallint
    order by n
  ) into v_reels
  from generate_series(1,30) as g(n);
  insert into public.talkzy_divine_jackpot_slots(slot_key,reels,result_ready,created_at)
    values(p_slot_key,v_reels,true,to_timestamp(p_slot_key))
    on conflict(slot_key) do nothing;
end;
$$;
revoke all on function public.talkzy_divine_jackpot_generate_second(bigint) from public,anon,authenticated;
grant execute on function public.talkzy_divine_jackpot_generate_second(bigint) to service_role;

do $$
declare v_job record;
begin
  for v_job in select jobid from cron.job where jobname='divine-jackpot-global-second-generator' loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$$;
select cron.schedule(
  'divine-jackpot-global-second-generator',
  '1 second',
  $$select public.talkzy_divine_jackpot_generate_second(floor(extract(epoch from clock_timestamp()))::bigint);$$
);
