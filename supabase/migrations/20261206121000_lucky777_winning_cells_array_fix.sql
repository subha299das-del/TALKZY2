-- Lucky 777: server-authoritative 3x3 results and atomic multi-payline wallet settlement.
-- Every winning one of the five classic paylines contributes its own payout.
-- A line multiplier is applied to the full spin bet, and all line payouts are summed.

create table if not exists public.talkzy_lucky777_slots (
  id uuid primary key default gen_random_uuid(),
  slot_key bigint not null unique,
  grid text[] not null check (cardinality(grid)=9),
  result_ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_lucky777_slots_created_idx
  on public.talkzy_lucky777_slots(created_at desc);

create table if not exists public.talkzy_lucky777_spins (
  id uuid primary key default gen_random_uuid(),
  spin_number bigint generated always as identity unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_id uuid not null references public.talkzy_lucky777_slots(id),
  bet_amount bigint not null check (bet_amount in (1000,5000,10000,50000,100000,500000,1000000,5000000)),
  payout bigint not null default 0 check (payout >= 0),
  winning_lines jsonb not null default '[]'::jsonb,
  winning_cells jsonb not null default '[]'::jsonb,
  request_key text not null,
  created_at timestamptz not null default now(),
  constraint talkzy_lucky777_spins_user_request_unique unique(user_id,request_key)
);
create index if not exists talkzy_lucky777_spins_user_created_idx
  on public.talkzy_lucky777_spins(user_id,created_at desc);
create index if not exists talkzy_lucky777_spins_created_idx
  on public.talkzy_lucky777_spins(created_at desc);

alter table public.talkzy_lucky777_slots enable row level security;
alter table public.talkzy_lucky777_spins enable row level security;
revoke all on public.talkzy_lucky777_slots from public,anon,authenticated;
revoke all on public.talkzy_lucky777_spins from public,anon,authenticated;
grant all on public.talkzy_lucky777_slots to service_role;
grant all on public.talkzy_lucky777_spins to service_role;

create or replace function public.talkzy_lucky777_spin(
  p_user_id uuid,p_bet_amount bigint,p_request_key text
) returns jsonb
language plpgsql
set search_path=''
as $$
declare
  v_now timestamptz:=clock_timestamp();
  v_slot_key bigint;
  v_slot public.talkzy_lucky777_slots;
  v_spin public.talkzy_lucky777_spins;
  v_existing public.talkzy_lucky777_spins;
  v_balance bigint;
  v_today bigint;
  v_grid text[];
  v_line_symbols text[];
  v_line_names text[]:=array['top','middle','bottom','diagonal_down','diagonal_up'];
  v_line_cells integer[][]:=array[
    array[1,2,3],array[4,5,6],array[7,8,9],array[1,5,9],array[7,5,3]
  ];
  v_symbols text[]:=array['SEVEN','BELL','DIAMOND','WATERMELON','GRAPES','MANGO','CHERRY'];
  v_line_index integer;
  v_multiplier numeric;
  v_line_payout bigint;
  v_payout bigint:=0;
  v_winning_lines jsonb:='[]'::jsonb;
  v_winning_cells jsonb:='[]'::jsonb;
  v_cell integer;
  v_cherries integer;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_user_id is null then raise exception 'USER_REQUIRED'; end if;
  if p_bet_amount not in (1000,5000,10000,50000,100000,500000,1000000,5000000) then
    raise exception 'INVALID_BET_AMOUNT';
  end if;
  if p_request_key is null or length(p_request_key)<12 or length(p_request_key)>100 then
    raise exception 'INVALID_REQUEST_KEY';
  end if;

  insert into public.talkzy_wallets(user_id,balance) values(p_user_id,0)
    on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets where user_id=p_user_id for update;

  select * into v_existing from public.talkzy_lucky777_spins
    where user_id=p_user_id and request_key=p_request_key;
  if found then
    select * into v_slot from public.talkzy_lucky777_slots where id=v_existing.slot_id;
    select coalesce(sum(payout),0)::bigint into v_today
      from public.talkzy_lucky777_spins
      where user_id=p_user_id
        and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
    return jsonb_build_object(
      'accepted',true,'duplicate',true,'spin_id',v_existing.id,'spin_number',v_existing.spin_number,
      'slot_key',v_slot.slot_key,'bet_amount',v_existing.bet_amount,
      'grid',jsonb_build_array(to_jsonb(v_slot.grid[1:3]),to_jsonb(v_slot.grid[4:6]),to_jsonb(v_slot.grid[7:9])),
      'winning_lines',v_existing.winning_lines,'winning_cells',v_existing.winning_cells,
      'payout',v_existing.payout,'balance',v_balance,'today_wins',v_today
    );
  end if;
  if v_balance<p_bet_amount then raise exception 'INSUFFICIENT_COINS'; end if;

  -- Shared immutable 1-second result slot. A uniform draw is used across the seven paytable symbols.
  v_slot_key:=floor(extract(epoch from v_now))::bigint;
  insert into public.talkzy_lucky777_slots(slot_key,grid)
    values(v_slot_key,array['SEVEN','SEVEN','SEVEN','SEVEN','SEVEN','SEVEN','SEVEN','SEVEN','SEVEN'])
    on conflict(slot_key) do nothing;
  select * into v_slot from public.talkzy_lucky777_slots where slot_key=v_slot_key for update;
  if not v_slot.result_ready then
    select array_agg(v_symbols[1+floor(random()*array_length(v_symbols,1))::integer] order by n)
      into v_grid from generate_series(1,9) g(n);
    update public.talkzy_lucky777_slots set grid=v_grid,result_ready=true
      where id=v_slot.id returning * into v_slot;
  else
    v_grid:=v_slot.grid;
  end if;

  -- Five specified paylines: three horizontal and two diagonals.
  for v_line_index in 1..5 loop
    v_line_symbols:=array[
      v_grid[v_line_cells[v_line_index][1]],
      v_grid[v_line_cells[v_line_index][2]],
      v_grid[v_line_cells[v_line_index][3]]
    ];
    v_multiplier:=0;
    if v_line_symbols[1]=v_line_symbols[2] and v_line_symbols[2]=v_line_symbols[3] then
      v_multiplier:=case v_line_symbols[1]
        when 'SEVEN' then 200 when 'BELL' then 60 when 'DIAMOND' then 20
        when 'WATERMELON' then 10 when 'GRAPES' then 6 when 'MANGO' then 3
        when 'CHERRY' then 1 else 0 end;
    else
      select count(*) into v_cherries from unnest(v_line_symbols) as sym where sym='CHERRY';
      if v_cherries=2 then v_multiplier:=0.6; end if;
    end if;

    if v_multiplier>0 then
      v_line_payout:=(p_bet_amount*v_multiplier)::bigint;
      v_payout:=v_payout+v_line_payout;
      v_winning_lines:=v_winning_lines||jsonb_build_array(jsonb_build_object(
        'line',v_line_names[v_line_index],
        'symbols',to_jsonb(v_line_symbols),
        'multiplier',v_multiplier,
        'payout',v_line_payout
      ));
      v_winning_cells:=v_winning_cells||jsonb_build_array(
        jsonb_build_array(v_line_cells[v_line_index][1]-1,mod(v_line_cells[v_line_index][1]-1,3)),
        jsonb_build_array(v_line_cells[v_line_index][2]-1,mod(v_line_cells[v_line_index][2]-1,3)),
        jsonb_build_array(v_line_cells[v_line_index][3]-1,mod(v_line_cells[v_line_index][3]-1,3))
      );
    end if;
  end loop;

  update public.talkzy_wallets set balance=balance-p_bet_amount,updated_at=v_now
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_lucky777_spins(user_id,slot_id,bet_amount,payout,winning_lines,winning_cells,request_key)
    values(p_user_id,v_slot.id,p_bet_amount,v_payout,v_winning_lines,v_winning_cells,p_request_key)
    returning * into v_spin;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,-p_bet_amount,v_balance,'lucky777_bet',v_spin.id,
      'Lucky 777 spin #'||v_spin.spin_number||' bet across five paylines');

  if v_payout>0 then
    update public.talkzy_wallets set balance=balance+v_payout,updated_at=v_now
      where user_id=p_user_id returning balance into v_balance;
    insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
      values(p_user_id,v_payout,v_balance,'lucky777_win',v_spin.id,
        'Lucky 777 spin #'||v_spin.spin_number||' combined winning-payline payout');
  end if;

  select coalesce(sum(payout),0)::bigint into v_today
    from public.talkzy_lucky777_spins
    where user_id=p_user_id
      and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');

  return jsonb_build_object(
    'accepted',true,'duplicate',false,'spin_id',v_spin.id,'spin_number',v_spin.spin_number,
    'slot_key',v_slot_key,'bet_amount',p_bet_amount,
    'grid',jsonb_build_array(to_jsonb(v_grid[1:3]),to_jsonb(v_grid[4:6]),to_jsonb(v_grid[7:9])),
    'winning_lines',v_winning_lines,'winning_cells',v_winning_cells,
    'payout',v_payout,'balance',v_balance,'today_wins',v_today
  );
end $$;

create or replace function public.talkzy_lucky777_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare v_balance bigint; v_today bigint; v_winners jsonb; v_active integer;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select coalesce((select balance from public.talkzy_wallets where user_id=p_user_id),0) into v_balance;
  select coalesce(sum(payout),0)::bigint into v_today
    from public.talkzy_lucky777_spins
    where user_id=p_user_id
      and created_at>=((now() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
  select count(distinct user_id)::integer into v_active
    from public.talkzy_lucky777_spins where created_at>=now()-interval '5 minutes';
  select coalesce(jsonb_agg(to_jsonb(w) order by w.coins desc),'[]'::jsonb) into v_winners
  from (
    select p.display_name,p.avatar_url,sum(s.payout)::bigint coins
    from public.talkzy_lucky777_spins s
    join public.talkzy_profiles p on p.id=s.user_id
    where s.payout>0 and s.created_at>=now()-interval '60 minutes'
    group by p.display_name,p.avatar_url,s.user_id
    order by sum(s.payout) desc,s.user_id limit 3
  ) w;
  return jsonb_build_object('balance',v_balance,'today_wins',v_today,
    'current_top_winners',v_winners,'active_players_count',coalesce(v_active,0));
end $$;

create or replace function public.talkzy_lucky777_get_history(
  p_user_id uuid,p_limit integer default 50,p_offset integer default 0
) returns jsonb language plpgsql set search_path='' as $$
declare v_history jsonb;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select coalesce(jsonb_agg(row_data order by created_at desc),'[]'::jsonb) into v_history
  from (
    select s.created_at,jsonb_build_object(
      'id',s.id,'spin_number',s.spin_number,'bet',s.bet_amount,'win',s.payout,
      'grid',jsonb_build_array(to_jsonb(slot.grid[1:3]),to_jsonb(slot.grid[4:6]),to_jsonb(slot.grid[7:9])),
      'winning_lines',s.winning_lines,'winning_cells',s.winning_cells,'created_at',s.created_at
    ) row_data
    from public.talkzy_lucky777_spins s
    join public.talkzy_lucky777_slots slot on slot.id=s.slot_id
    where s.user_id=p_user_id
    order by s.created_at desc,s.spin_number desc
    limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(coalesce(p_offset,0),0)
  ) h;
  return v_history;
end $$;

revoke all on function public.talkzy_lucky777_spin(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.talkzy_lucky777_get_state(uuid) from public,anon,authenticated;
revoke all on function public.talkzy_lucky777_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_lucky777_spin(uuid,bigint,text) to service_role;
grant execute on function public.talkzy_lucky777_get_state(uuid) to service_role;
grant execute on function public.talkzy_lucky777_get_history(uuid,integer,integer) to service_role;
