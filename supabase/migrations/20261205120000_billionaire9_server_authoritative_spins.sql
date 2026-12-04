-- Billionaire 9: server-authoritative 3x3 spins, shared one-second results and real TALKZY wallet settlement.
-- All users who spin during the same UTC epoch second receive the same 3x3 grid.
-- The server evaluates all 27 paylines and the Lion WILD substitution rule.

create table if not exists public.talkzy_billionaire9_slots (
  id uuid primary key default gen_random_uuid(),
  slot_key bigint not null unique,
  grid text[] not null check (cardinality(grid)=9),
  result_ready boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_billionaire9_slots_created_idx
  on public.talkzy_billionaire9_slots(created_at desc);

create table if not exists public.talkzy_billionaire9_spins (
  id uuid primary key default gen_random_uuid(),
  spin_number bigint generated always as identity unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_id uuid not null references public.talkzy_billionaire9_slots(id),
  line_bet bigint not null check (line_bet >= 1 and line_bet <= 100000),
  bet_amount bigint not null check (bet_amount = line_bet * 27),
  payout bigint not null default 0 check (payout >= 0),
  winning_cells jsonb not null default '[]'::jsonb,
  request_key text not null,
  created_at timestamptz not null default now(),
  constraint talkzy_billionaire9_spins_user_request_unique unique(user_id,request_key)
);
create index if not exists talkzy_billionaire9_spins_user_created_idx
  on public.talkzy_billionaire9_spins(user_id,created_at desc);
create index if not exists talkzy_billionaire9_spins_created_idx
  on public.talkzy_billionaire9_spins(created_at desc);

alter table public.talkzy_billionaire9_slots enable row level security;
alter table public.talkzy_billionaire9_spins enable row level security;
revoke all on public.talkzy_billionaire9_slots from public,anon,authenticated;
revoke all on public.talkzy_billionaire9_spins from public,anon,authenticated;
grant all on public.talkzy_billionaire9_slots to service_role;
grant all on public.talkzy_billionaire9_spins to service_role;

create or replace function public.talkzy_billionaire9_spin(
  p_user_id uuid,p_line_bet bigint,p_request_key text
) returns jsonb
language plpgsql
set search_path=''
as $$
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
      'balance',v_balance,'today_wins',v_today
    );
  end if;
  if v_balance<v_bet_amount then raise exception 'INSUFFICIENT_COINS'; end if;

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

  update public.talkzy_wallets set balance=balance-v_bet_amount,updated_at=v_now
    where user_id=p_user_id returning balance into v_balance;
  insert into public.talkzy_billionaire9_spins(user_id,slot_id,line_bet,bet_amount,payout,winning_cells,request_key)
    values(p_user_id,v_slot.id,p_line_bet,v_bet_amount,v_payout,v_winning_cells,p_request_key)
    returning * into v_spin;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(p_user_id,-v_bet_amount,v_balance,'billionaire9_bet',v_spin.id,
      'Billionaire 9 spin #'||v_spin.spin_number||' bet across 27 paylines');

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
    'winning_cells',v_winning_cells,'payout',v_payout,'balance',v_balance,'today_wins',v_today
  );
end $$;

create or replace function public.talkzy_billionaire9_get_state(p_user_id uuid)
returns jsonb language plpgsql set search_path='' as $$
declare v_balance bigint; v_today bigint; v_winners jsonb;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select coalesce((select balance from public.talkzy_wallets where user_id=p_user_id),0)
    into v_balance;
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
  return jsonb_build_object('balance',coalesce(v_balance,0),'today_wins',coalesce(v_today,0),'top_winners',v_winners);
end $$;

create or replace function public.talkzy_billionaire9_get_history(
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
      'id',s.id,'spin_number',s.spin_number,'line_bet',s.line_bet,
      'bet',s.bet_amount,'win',s.payout,
      'grid',jsonb_build_array(to_jsonb(slot.grid[1:3]),to_jsonb(slot.grid[4:6]),to_jsonb(slot.grid[7:9])),
      'winning_cells',s.winning_cells,'slot_key',slot.slot_key,'created_at',s.created_at
    ) row_data
    from public.talkzy_billionaire9_spins s
    join public.talkzy_billionaire9_slots slot on slot.id=s.slot_id
    where s.user_id=p_user_id
    order by s.created_at desc,s.spin_number desc
    limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(coalesce(p_offset,0),0)
  ) h;
  return v_history;
end $$;

revoke all on function public.talkzy_billionaire9_spin(uuid,bigint,text) from public,anon,authenticated;
revoke all on function public.talkzy_billionaire9_get_state(uuid) from public,anon,authenticated;
revoke all on function public.talkzy_billionaire9_get_history(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.talkzy_billionaire9_spin(uuid,bigint,text) to service_role;
grant execute on function public.talkzy_billionaire9_get_state(uuid) to service_role;
grant execute on function public.talkzy_billionaire9_get_history(uuid,integer,integer) to service_role;
