-- Billionaire 9: server-authoritative three free spins after three FREE symbols.
ALTER TABLE public.talkzy_billionaire9_spins
  ADD COLUMN IF NOT EXISTS is_free_spin boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS free_spins_awarded integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS free_spins_remaining_after integer NOT NULL DEFAULT 0;
ALTER TABLE public.talkzy_billionaire9_spins
  DROP CONSTRAINT IF EXISTS talkzy_billionaire9_spins_bet_amount_check;
ALTER TABLE public.talkzy_billionaire9_spins
  ADD CONSTRAINT talkzy_billionaire9_spins_bet_amount_check
  CHECK (bet_amount=0 OR bet_amount=line_bet*27);
CREATE TABLE IF NOT EXISTS public.talkzy_billionaire9_free_spins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  remaining integer NOT NULL DEFAULT 0 CHECK (remaining>=0 AND remaining<=300),
  line_bet bigint NOT NULL DEFAULT 20 CHECK (line_bet>=1 AND line_bet<=100000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.talkzy_billionaire9_free_spins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.talkzy_billionaire9_free_spins FROM public,anon,authenticated;
GRANT ALL ON public.talkzy_billionaire9_free_spins TO service_role;
CREATE OR REPLACE FUNCTION public.talkzy_billionaire9_spin(p_user_id uuid, p_line_bet bigint, p_request_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare
  v_now timestamptz:=clock_timestamp();
  v_slot_key bigint;
  v_slot public.talkzy_billionaire9_slots;
  v_spin public.talkzy_billionaire9_spins;
  v_existing public.talkzy_billionaire9_spins;
  v_balance bigint;
  v_today bigint;
  v_grid text[];
  v_ids text[];
  v_symbol text;
  v_base text;
  v_multiplier integer;
  v_payout bigint:=0;
  v_winning_cells jsonb:='[]'::jsonb;
  v_line integer;
  v_row1 integer;
  v_row2 integer;
  v_row3 integer;
  v_bet_amount bigint;
  v_free_spins integer:=0;
  v_free_bet bigint:=0;
  v_free_awarded integer:=0;
  v_is_free boolean:=false;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  if p_line_bet<1 or p_line_bet>100000 then raise exception 'INVALID_BET_AMOUNT'; end if;
  if p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100 then raise exception 'INVALID_REQUEST_KEY'; end if;
  v_bet_amount:=p_line_bet*27;

  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0)
    on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;

  select * into v_existing from public.talkzy_billionaire9_spins
    where user_id=p_user_id and request_key=p_request_key;
  if found then
    select grid into v_grid from public.talkzy_billionaire9_slots where id=v_existing.slot_id;
    select coalesce(sum(payout),0)::bigint into v_today
      from public.talkzy_billionaire9_spins
      where user_id=p_user_id
        and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
    return jsonb_build_object(
      'accepted',true,'duplicate',true,'spin_id',v_existing.id,'spin_number',v_existing.spin_number,
      'slot_key',(select slot_key from public.talkzy_billionaire9_slots where id=v_existing.slot_id),
      'line_bet',v_existing.line_bet,'bet_amount',v_existing.bet_amount,
      'grid',jsonb_build_array(to_jsonb(v_grid[1:3]),to_jsonb(v_grid[4:6]),to_jsonb(v_grid[7:9])),
      'winning_cells',v_existing.winning_cells,'payout',v_existing.payout,
      'is_free_spin',v_existing.is_free_spin,'free_spins_awarded',v_existing.free_spins_awarded,
      'free_spins_remaining',v_existing.free_spins_remaining_after,
      'balance',v_balance,'today_wins',v_today
    );
  end if;
  insert into public.talkzy_billionaire9_free_spins(user_id,remaining,line_bet)
    values(p_user_id,0,p_line_bet) on conflict(user_id) do nothing;
  select remaining,line_bet into v_free_spins,v_free_bet
    from public.talkzy_billionaire9_free_spins where user_id=p_user_id for update;
  if v_free_spins>0 then
    if p_line_bet<>v_free_bet then raise exception 'FREE_SPIN_BET_LOCKED'; end if;
    v_is_free:=true;
    v_bet_amount:=0;
    update public.talkzy_billionaire9_free_spins set remaining=remaining-1,updated_at=v_now
      where user_id=p_user_id returning remaining into v_free_spins;
  elsif v_balance<v_bet_amount then
    raise exception 'INSUFFICIENT_COINS';
  end if;

  -- One UTC epoch-second slot: every player's spin in this second shares this immutable grid.
  v_slot_key:=floor(extract(epoch from v_now))::bigint;
  insert into public.talkzy_billionaire9_slots(slot_key,grid)
    values(v_slot_key,array['J','J','J','J','J','J','J','J','J'])
    on conflict(slot_key) do nothing;
  select * into v_slot from public.talkzy_billionaire9_slots where slot_key=v_slot_key for update;

  if not v_slot.result_ready then
    select array_agg(
      case when r<0.17 then 'J'
           when r<0.32 then 'Q'
           when r<0.46 then 'K'
           when r<0.58 then 'A'
           when r<0.70 then 'E'
           when r<0.81 then 'T'
           when r<0.88 then 'W'
           when r<0.93 then 'C'
           when r<0.98 then 'F'
           else 'P' end
      order by n
    ) into v_grid
    from generate_series(1,9) g(n)
    cross join lateral (select random() as r where g.n is not null) sample;
    update public.talkzy_billionaire9_slots set grid=v_grid,result_ready=true
      where id=v_slot.id returning * into v_slot;
  else
    v_grid:=v_slot.grid;
  end if;

  -- The 27 lines are every possible row choice across the three columns.
  -- Each paying line contributes line bet x symbol multiplier. Lion (W) substitutes.
  for v_line in 0..26 loop
    v_row1:=floor(v_line/9)::integer+1;
    v_row2:=floor(mod(v_line,9)/3)::integer+1;
    v_row3:=mod(v_line,3)+1;
    v_ids:=array[
      v_grid[(v_row1-1)*3+1],
      v_grid[(v_row2-1)*3+2],
      v_grid[(v_row3-1)*3+3]
    ];
    v_base:=null;
    foreach v_symbol in array v_ids loop
      if v_symbol<>'W' then v_base:=v_symbol; exit; end if;
    end loop;
    if v_base is null then v_base:='W'; end if;

    if v_ids[1] in (v_base,'W') and v_ids[2] in (v_base,'W') and v_ids[3] in (v_base,'W') then
      v_multiplier:=case v_base
        when 'J' then 4 when 'Q' then 8 when 'K' then 15 when 'A' then 25
        when 'E' then 40 when 'T' then 100 when 'W' then 200 else 0 end;
      if v_multiplier>0 then
        v_payout:=v_payout+(p_line_bet*v_multiplier);
        v_winning_cells:=v_winning_cells||jsonb_build_array(
          jsonb_build_array(v_row1-1,0),
          jsonb_build_array(v_row2-1,1),
          jsonb_build_array(v_row3-1,2)
        );
      end if;
    end if;
  end loop;

  if not v_is_free then
    update public.talkzy_wallets set balance=balance-v_bet_amount,updated_at=v_now
      where user_id=p_user_id returning balance into v_balance;
  end if;
  v_free_awarded:=case when (select count(*) from unnest(v_grid) symbol where symbol='F')>=3 then 3 else 0 end;
  update public.talkzy_billionaire9_free_spins
    set remaining=remaining+v_free_awarded,
        line_bet=case when remaining=0 and v_free_awarded>0 then p_line_bet else line_bet end,
        updated_at=v_now
    where user_id=p_user_id returning remaining into v_free_spins;
  insert into public.talkzy_billionaire9_spins(user_id,slot_id,line_bet,bet_amount,payout,winning_cells,request_key,is_free_spin,free_spins_awarded,free_spins_remaining_after)
    values(p_user_id,v_slot.id,p_line_bet,v_bet_amount,v_payout,v_winning_cells,p_request_key,v_is_free,v_free_awarded,v_free_spins)
    returning * into v_spin;
  if not v_is_free then
    insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
      values(p_user_id,-v_bet_amount,v_balance,'billionaire9_bet',v_spin.id,
        'Billionaire 9 spin #'||v_spin.spin_number||' bet across 27 paylines');
  end if;

  if v_payout>0 then
    update public.talkzy_wallets set balance=balance+v_payout,updated_at=v_now
      where user_id=p_user_id returning balance into v_balance;
    insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
      values(p_user_id,v_payout,v_balance,'billionaire9_win',v_spin.id,
        'Billionaire 9 spin #'||v_spin.spin_number||' payout');
  end if;

  select coalesce(sum(payout),0)::bigint into v_today
    from public.talkzy_billionaire9_spins
    where user_id=p_user_id
      and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');

  return jsonb_build_object(
    'accepted',true,'duplicate',false,'spin_id',v_spin.id,'spin_number',v_spin.spin_number,
    'slot_key',v_slot_key,'line_bet',p_line_bet,'bet_amount',v_bet_amount,
    'grid',jsonb_build_array(to_jsonb(v_grid[1:3]),to_jsonb(v_grid[4:6]),to_jsonb(v_grid[7:9])),
    'winning_cells',v_winning_cells,'payout',v_payout,'is_free_spin',v_is_free,
    'free_spins_awarded',v_free_awarded,'free_spins_remaining',v_free_spins,
    'balance',v_balance,'today_wins',v_today
  );
end $function$
;
CREATE OR REPLACE FUNCTION public.talkzy_billionaire9_get_state(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare v_balance bigint; v_today bigint; v_winners jsonb; v_free_spins integer:=0; v_free_bet bigint:=0;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select coalesce((select balance from public.talkzy_wallets where user_id=p_user_id),0)
    into v_balance;
  select remaining,line_bet into v_free_spins,v_free_bet from public.talkzy_billionaire9_free_spins where user_id=p_user_id;
  select coalesce(sum(payout),0)::bigint into v_today
    from public.talkzy_billionaire9_spins
    where user_id=p_user_id
      and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select coalesce(jsonb_agg(jsonb_build_object(
    'rank',q.rank,'user_id',q.user_id,'display_name',q.display_name,
    'talkzy_id',q.talkzy_id,'avatar_url',q.avatar_url,'coins',q.coins
  ) order by q.rank),'[]'::jsonb) into v_winners
  from (
    select totals.user_id,p.display_name,p.talkzy_id,p.avatar_url,totals.coins,
      row_number() over(order by totals.coins desc,totals.user_id)::integer rank
    from (
      select user_id,sum(payout)::bigint coins
      from public.talkzy_billionaire9_spins
      where payout>0
        and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata')
      group by user_id
    ) totals
    join public.talkzy_profiles p on p.id=totals.user_id
    order by totals.coins desc,totals.user_id limit 30
  ) q;
  return jsonb_build_object('balance',coalesce(v_balance,0),'today_wins',coalesce(v_today,0),'top_winners',v_winners,'free_spins_remaining',coalesce(v_free_spins,0),'free_spin_line_bet',v_free_bet);
end $function$
;
