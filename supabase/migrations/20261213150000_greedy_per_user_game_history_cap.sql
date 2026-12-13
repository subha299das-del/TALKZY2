-- Keep a bounded, user-facing history without deleting financial or settlement records.
create table if not exists public.talkzy_greedy_history (
  id bigserial primary key,
  game_key text not null check (game_key in (
    'royal77','divine_jackpot','royal_fruit','lucky_elephant','jungle_kingdom',
    'ruby_jackpot','billionaire9','lucky777','crash_rocket','three_patti'
  )),
  user_id uuid not null,
  source_event_id text not null,
  source_created_at timestamptz not null,
  payload jsonb not null,
  captured_at timestamptz not null default clock_timestamp(),
  unique (game_key,user_id,source_event_id)
);
create index if not exists talkzy_greedy_history_user_game_order_idx
  on public.talkzy_greedy_history(game_key,user_id,source_created_at desc,id desc);
alter table public.talkzy_greedy_history enable row level security;
revoke all on public.talkzy_greedy_history from public, anon, authenticated;
grant select on public.talkzy_greedy_history to service_role;
grant usage,select on sequence public.talkzy_greedy_history_id_seq to service_role;

create or replace function public.talkzy_store_greedy_history(
  p_game_key text,p_user_id uuid,p_source_event_id text,p_created_at timestamptz,p_payload jsonb
) returns void
language plpgsql security definer set search_path=''
as $$
begin
  if p_user_id is null or p_source_event_id is null or p_created_at is null or p_payload is null then
    return;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_game_key||':'||p_user_id::text,0)
  );
  insert into public.talkzy_greedy_history(game_key,user_id,source_event_id,source_created_at,payload)
  values(p_game_key,p_user_id,p_source_event_id,p_created_at,p_payload)
  on conflict(game_key,user_id,source_event_id) do update set
    source_created_at=excluded.source_created_at,payload=excluded.payload;

  delete from public.talkzy_greedy_history h
  where h.game_key=p_game_key and h.user_id=p_user_id
    and h.id in (
      select id from public.talkzy_greedy_history
      where game_key=p_game_key and user_id=p_user_id
      order by source_created_at desc,id desc
      offset 20000
    );
end;
$$;
revoke all on function public.talkzy_store_greedy_history(text,uuid,text,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.talkzy_store_greedy_history(text,uuid,text,timestamptz,jsonb) to service_role;

create or replace function public.talkzy_capture_greedy_spin_history()
returns trigger language plpgsql security definer set search_path=''
as $$
declare v_payload jsonb;
begin
  if tg_table_name='talkzy_royal77_spins' then
    select jsonb_build_object('id',s.id,'spin_number',s.spin_number,'bet',s.bet_amount,'win',s.payout,
      'reels',to_jsonb(slot.reels),'multiplier',slot.multiplier,'slot_key',slot.slot_key,'created_at',s.created_at)
    into v_payload from public.talkzy_royal77_spins s
    join public.talkzy_royal77_slots slot on slot.id=s.slot_id where s.id=new.id;
    perform public.talkzy_store_greedy_history('royal77',new.user_id,new.id::text,new.created_at,v_payload);
  elsif tg_table_name='talkzy_divine_jackpot_spins' then
    v_payload:=jsonb_build_object('spin_id',new.id,'spin_number',new.spin_number,'bet_amount',new.bet_amount,
      'payout',new.payout,'reels',to_jsonb(new.reels),'winning_lines',new.winning_lines,'created_at',new.created_at);
    perform public.talkzy_store_greedy_history('divine_jackpot',new.user_id,new.id::text,new.created_at,v_payload);
  elsif tg_table_name='talkzy_billionaire9_spins' then
    select jsonb_build_object('id',s.id,'spin_number',s.spin_number,'line_bet',s.line_bet,
      'bet',s.bet_amount,'win',s.payout,
      'grid',jsonb_build_array(to_jsonb(slot.grid[1:3]),to_jsonb(slot.grid[4:6]),to_jsonb(slot.grid[7:9])),
      'winning_cells',s.winning_cells,'slot_key',slot.slot_key,'created_at',s.created_at)
    into v_payload from public.talkzy_billionaire9_spins s
    join public.talkzy_billionaire9_slots slot on slot.id=s.slot_id where s.id=new.id;
    perform public.talkzy_store_greedy_history('billionaire9',new.user_id,new.id::text,new.created_at,v_payload);
  elsif tg_table_name='talkzy_lucky777_spins' then
    select jsonb_build_object('id',s.id,'spin_number',s.spin_number,'bet',s.bet_amount,'win',s.payout,
      'grid',jsonb_build_array(to_jsonb(slot.grid[1:3]),to_jsonb(slot.grid[4:6]),to_jsonb(slot.grid[7:9])),
      'winning_lines',s.winning_lines,'winning_cells',s.winning_cells,'created_at',s.created_at)
    into v_payload from public.talkzy_lucky777_spins s
    join public.talkzy_lucky777_slots slot on slot.id=s.slot_id where s.id=new.id;
    perform public.talkzy_store_greedy_history('lucky777',new.user_id,new.id::text,new.created_at,v_payload);
  end if;
  return new;
end;
$$;
revoke all on function public.talkzy_capture_greedy_spin_history() from public,anon,authenticated;

create trigger talkzy_capture_royal77_history after insert on public.talkzy_royal77_spins
for each row execute function public.talkzy_capture_greedy_spin_history();
create trigger talkzy_capture_divine_history after insert on public.talkzy_divine_jackpot_spins
for each row execute function public.talkzy_capture_greedy_spin_history();
create trigger talkzy_capture_billionaire9_history after insert on public.talkzy_billionaire9_spins
for each row execute function public.talkzy_capture_greedy_spin_history();
create trigger talkzy_capture_lucky777_history after insert on public.talkzy_lucky777_spins
for each row execute function public.talkzy_capture_greedy_spin_history();

create or replace function public.talkzy_capture_greedy_round_history()
returns trigger language plpgsql security definer set search_path=''
as $$
declare
  u record;
  v_payload jsonb;
  v_daily bigint;
begin
  if tg_table_name='talkzy_royal_fruit_rounds' then
    if new.phase not in ('result','completed') or new.winning_fruit is null then return new; end if;
    select count(*) into v_daily from public.talkzy_royal_fruit_rounds x
      where (x.started_at at time zone 'Asia/Kolkata')::date=(new.started_at at time zone 'Asia/Kolkata')::date
      and (x.started_at,x.round_number)<=(new.started_at,new.round_number);
    for u in select distinct user_id from public.talkzy_royal_fruit_bets where round_id=new.id loop
      select jsonb_build_object('round_number',v_daily,'played_at',new.started_at,
        'bets',coalesce((select jsonb_agg(jsonb_build_object('fruit',q.fruit,'amount',q.amount) order by q.fruit)
          from (select fruit,sum(amount)::bigint amount from public.talkzy_royal_fruit_bets
            where round_id=new.id and user_id=u.user_id group by fruit) q),'[]'::jsonb),
        'winning_fruit',new.winning_fruit,
        'winning_amount',nullif(coalesce((select sum(l.amount)::bigint from public.talkzy_coin_ledger l
          where l.user_id=u.user_id and l.event_type='fruit_crown_win' and l.reference_id=new.id and l.amount>0),0),0))
      into v_payload;
      perform public.talkzy_store_greedy_history('royal_fruit',u.user_id,new.id::text,new.started_at,v_payload);
    end loop;
  elsif tg_table_name='talkzy_lucky_elephant_rounds' then
    if new.phase not in ('result','completed') or new.winning_food is null then return new; end if;
    select count(*) into v_daily from public.talkzy_lucky_elephant_rounds x
      where (x.started_at at time zone 'Asia/Kolkata')::date=(new.started_at at time zone 'Asia/Kolkata')::date
      and (x.started_at,x.round_number)<=(new.started_at,new.round_number);
    for u in select distinct user_id from public.talkzy_lucky_elephant_bets where round_id=new.id loop
      select jsonb_build_object('round_number',v_daily,'started_at',new.started_at,
        'bets',coalesce((select jsonb_agg(jsonb_build_object('food',q.food,'amount',q.amount) order by q.food)
          from (select food,sum(amount)::bigint amount from public.talkzy_lucky_elephant_bets
            where round_id=new.id and user_id=u.user_id group by food) q),'[]'::jsonb),
        'winning_food',new.winning_food,
        'winning_amount',nullif(coalesce((select sum(l.amount)::bigint from public.talkzy_coin_ledger l
          where l.user_id=u.user_id and l.event_type='lucky_elephant_win' and l.reference_id=new.id and l.amount>0),0),0))
      into v_payload;
      perform public.talkzy_store_greedy_history('lucky_elephant',u.user_id,new.id::text,new.started_at,v_payload);
    end loop;
  elsif tg_table_name='talkzy_jungle_kingdom_rounds' then
    if new.phase not in ('result','completed') or new.winning_animal is null then return new; end if;
    select count(*) into v_daily from public.talkzy_jungle_kingdom_rounds x
      where (x.started_at at time zone 'Asia/Kolkata')::date=(new.started_at at time zone 'Asia/Kolkata')::date
      and (x.started_at,x.round_number)<=(new.started_at,new.round_number);
    for u in select distinct user_id from public.talkzy_jungle_kingdom_bets where round_id=new.id loop
      select jsonb_build_object('round_number',v_daily,'started_at',new.started_at,
        'bets',coalesce((select jsonb_agg(jsonb_build_object('animal',q.animal,'amount',q.amount) order by q.animal)
          from (select animal,sum(amount)::bigint amount from public.talkzy_jungle_kingdom_bets
            where round_id=new.id and user_id=u.user_id group by animal) q),'[]'::jsonb),
        'winning_animal',new.winning_animal,
        'winning_amount',nullif(coalesce((select sum(l.amount)::bigint from public.talkzy_coin_ledger l
          where l.user_id=u.user_id and l.event_type='jungle_kingdom_win' and l.reference_id=new.id and l.amount>0),0),0))
      into v_payload;
      perform public.talkzy_store_greedy_history('jungle_kingdom',u.user_id,new.id::text,new.started_at,v_payload);
    end loop;
  elsif tg_table_name='talkzy_ruby_jackpot_rounds' then
    if new.phase not in ('result','completed') or new.winning_symbol is null then return new; end if;
    for u in select distinct user_id from public.talkzy_ruby_jackpot_bets where round_id=new.id loop
      select jsonb_build_object('id',new.id,'round',new.daily_round_number,'result',new.winning_symbol,
        'bet',coalesce((select sum(amount)::bigint from public.talkzy_ruby_jackpot_bets where round_id=new.id and user_id=u.user_id),0),
        'win',coalesce((select sum(amount*case symbol when '77' then 7 else 2 end)::bigint
          from public.talkzy_ruby_jackpot_bets where round_id=new.id and user_id=u.user_id and symbol=new.winning_symbol),0),
        'bets',coalesce((select jsonb_agg(jsonb_build_object('symbol',q.symbol,'amount',q.amount) order by q.symbol)
          from (select symbol,sum(amount)::bigint amount from public.talkzy_ruby_jackpot_bets
            where round_id=new.id and user_id=u.user_id group by symbol) q),'[]'::jsonb),
        'created_at',new.started_at) into v_payload;
      perform public.talkzy_store_greedy_history('ruby_jackpot',u.user_id,new.id::text,new.started_at,v_payload);
    end loop;
  elsif tg_table_name='talkzy_three_patti_rounds' then
    if not new.payout_settled then return new; end if;
    for u in select b.* from public.talkzy_three_patti_bets b where b.round_id=new.id loop
      v_payload:=jsonb_build_object('id',u.id,'seat',u.seat,'amount',u.amount,'created_at',u.created_at,
        'talkzy_three_patti_rounds',jsonb_build_object('daily_round_number',new.daily_round_number,
          'game_day',new.game_day,'winning_seat',new.winning_seat,'phase',new.phase));
      perform public.talkzy_store_greedy_history('three_patti',u.user_id,u.id::text,u.created_at,v_payload);
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function public.talkzy_capture_greedy_round_history() from public,anon,authenticated;

create trigger talkzy_capture_fruit_round_history after update of phase on public.talkzy_royal_fruit_rounds
for each row when (new.phase in ('result','completed'))
execute function public.talkzy_capture_greedy_round_history();
create trigger talkzy_capture_elephant_round_history after update of phase on public.talkzy_lucky_elephant_rounds
for each row when (new.phase in ('result','completed') and old.phase is distinct from new.phase)
execute function public.talkzy_capture_greedy_round_history();
create trigger talkzy_capture_jungle_round_history after update of phase on public.talkzy_jungle_kingdom_rounds
for each row when (new.phase in ('result','completed') and old.phase is distinct from new.phase)
execute function public.talkzy_capture_greedy_round_history();
create trigger talkzy_capture_ruby_round_history after update of phase on public.talkzy_ruby_jackpot_rounds
for each row when (new.phase in ('result','completed') and old.phase is distinct from new.phase)
execute function public.talkzy_capture_greedy_round_history();
create trigger talkzy_capture_three_patti_round_history after update of payout_settled on public.talkzy_three_patti_rounds
for each row when (new.payout_settled)
execute function public.talkzy_capture_greedy_round_history();

create or replace function public.talkzy_capture_crash_rocket_history()
returns trigger language plpgsql security definer set search_path=''
as $$
declare u record;
begin
  if new.settled_at is null then return new; end if;
  for u in
    select b.*,r.round_number,r.daily_round_number,r.phase,r.crash_multiplier
    from public.talkzy_crash_rocket_bets b
    join public.talkzy_crash_rocket_rounds r on r.id=b.round_id
    where b.round_id=new.id
  loop
    perform public.talkzy_store_greedy_history('crash_rocket',u.user_id,u.id::text,u.created_at,
      jsonb_build_object('id',u.id,'round_id',new.id,'amount',u.amount,'created_at',u.created_at,
        'talkzy_crash_rocket_rounds',jsonb_build_object('round_number',u.round_number,
          'daily_round_number',u.daily_round_number,'phase',u.phase,'crash_multiplier',u.crash_multiplier)));
  end loop;
  return new;
end;
$$;
revoke all on function public.talkzy_capture_crash_rocket_history() from public,anon,authenticated;
create trigger talkzy_capture_crash_rocket_history after update of settled_at on public.talkzy_crash_rocket_rounds
for each row when (new.settled_at is not null)
execute function public.talkzy_capture_crash_rocket_history();


create or replace function public.talkzy_refresh_greedy_history_after_payout()
returns trigger language plpgsql security definer set search_path=''
as $
begin
  if new.event_type='fruit_crown_win' then
    update public.talkzy_royal_fruit_rounds set phase=phase where id=new.reference_id;
  elsif new.event_type='lucky_elephant_win' then
    update public.talkzy_lucky_elephant_rounds set phase=phase where id=new.reference_id;
  elsif new.event_type='jungle_kingdom_win' then
    update public.talkzy_jungle_kingdom_rounds set phase=phase where id=new.reference_id;
  end if;
  return new;
end;
$;
revoke all on function public.talkzy_refresh_greedy_history_after_payout() from public,anon,authenticated;
create trigger talkzy_refresh_greedy_history_after_payout
after insert on public.talkzy_coin_ledger
for each row when (new.event_type in ('fruit_crown_win','lucky_elephant_win','jungle_kingdom_win'))
execute function public.talkzy_refresh_greedy_history_after_payout();


-- Backfill existing settled spins and rounds. Idempotent by the source event key.
do $$
declare r record;
begin
  for r in select * from public.talkzy_royal77_spins order by created_at,id loop
    perform public.talkzy_store_greedy_history('royal77',r.user_id,r.id::text,r.created_at,
      (select jsonb_build_object('id',s.id,'spin_number',s.spin_number,'bet',s.bet_amount,'win',s.payout,
        'reels',to_jsonb(slot.reels),'multiplier',slot.multiplier,'slot_key',slot.slot_key,'created_at',s.created_at)
       from public.talkzy_royal77_spins s join public.talkzy_royal77_slots slot on slot.id=s.slot_id where s.id=r.id));
  end loop;
  for r in select * from public.talkzy_divine_jackpot_spins order by created_at,id loop
    perform public.talkzy_store_greedy_history('divine_jackpot',r.user_id,r.id::text,r.created_at,
      jsonb_build_object('spin_id',r.id,'spin_number',r.spin_number,'bet_amount',r.bet_amount,
        'payout',r.payout,'reels',to_jsonb(r.reels),'winning_lines',r.winning_lines,'created_at',r.created_at));
  end loop;
  for r in select * from public.talkzy_billionaire9_spins order by created_at,id loop
    perform public.talkzy_store_greedy_history('billionaire9',r.user_id,r.id::text,r.created_at,
      (select jsonb_build_object('id',s.id,'spin_number',s.spin_number,'line_bet',s.line_bet,'bet',s.bet_amount,
        'win',s.payout,'grid',jsonb_build_array(to_jsonb(slot.grid[1:3]),to_jsonb(slot.grid[4:6]),to_jsonb(slot.grid[7:9])),
        'winning_cells',s.winning_cells,'slot_key',slot.slot_key,'created_at',s.created_at)
       from public.talkzy_billionaire9_spins s join public.talkzy_billionaire9_slots slot on slot.id=s.slot_id where s.id=r.id));
  end loop;
  for r in select * from public.talkzy_lucky777_spins order by created_at,id loop
    perform public.talkzy_store_greedy_history('lucky777',r.user_id,r.id::text,r.created_at,
      (select jsonb_build_object('id',s.id,'spin_number',s.spin_number,'bet',s.bet_amount,'win',s.payout,
        'grid',jsonb_build_array(to_jsonb(slot.grid[1:3]),to_jsonb(slot.grid[4:6]),to_jsonb(slot.grid[7:9])),
        'winning_lines',s.winning_lines,'winning_cells',s.winning_cells,'created_at',s.created_at)
       from public.talkzy_lucky777_spins s join public.talkzy_lucky777_slots slot on slot.id=s.slot_id where s.id=r.id));
  end loop;
  -- Round-based games are backfilled only after the authoritative result is final.
  for r in select * from public.talkzy_royal_fruit_rounds where phase in ('result','completed') and winning_fruit is not null order by started_at,round_number loop
    update public.talkzy_royal_fruit_rounds set phase=phase where id=r.id;
  end loop;
  for r in select * from public.talkzy_lucky_elephant_rounds where phase in ('result','completed') and winning_food is not null order by started_at,round_number loop
    update public.talkzy_lucky_elephant_rounds set phase=phase where id=r.id;
  end loop;
  for r in select * from public.talkzy_jungle_kingdom_rounds where phase in ('result','completed') and winning_animal is not null order by started_at,round_number loop
    update public.talkzy_jungle_kingdom_rounds set phase=phase where id=r.id;
  end loop;
  for r in select * from public.talkzy_ruby_jackpot_rounds where phase in ('result','completed') and winning_symbol is not null order by started_at,round_number loop
    update public.talkzy_ruby_jackpot_rounds set phase=phase where id=r.id;
  end loop;
  for r in select * from public.talkzy_three_patti_rounds where payout_settled loop
    update public.talkzy_three_patti_rounds set payout_settled=true where id=r.id;
  end loop;
  for r in select * from public.talkzy_crash_rocket_rounds where settled_at is not null loop
    update public.talkzy_crash_rocket_rounds set settled_at=settled_at where id=r.id;
  end loop;
end;
$$;

-- Replace spin history readers with the capped, snapshotted history.
create or replace function public.talkzy_royal77_get_history(p_user_id uuid,p_limit integer default 50,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='royal77' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_divine_jackpot_get_history(p_user_id uuid,p_limit integer,p_offset integer)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='divine_jackpot' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_billionaire9_get_history(p_user_id uuid,p_limit integer default 50,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='billionaire9' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_lucky777_get_history(p_user_id uuid,p_limit integer default 50,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='lucky777' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,50),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_royal_fruit_get_history(p_user_id uuid,p_limit integer default 20,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='royal_fruit' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_lucky_elephant_get_history(p_user_id uuid,p_limit integer default 20,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='lucky_elephant' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_jungle_kingdom_get_history(p_user_id uuid,p_limit integer default 20,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='jungle_kingdom' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,20),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

create or replace function public.talkzy_ruby_jackpot_get_history(p_user_id uuid,p_limit integer default 30,p_offset integer default 0)
returns jsonb language plpgsql set search_path=''
as $$
declare v jsonb;
begin
 if coalesce(auth.jwt()->>'role','')<>'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 select coalesce(jsonb_agg(payload order by source_created_at desc,id desc),'[]'::jsonb) into v
 from (select payload,source_created_at,id from public.talkzy_greedy_history where game_key='ruby_jackpot' and user_id=p_user_id
 order by source_created_at desc,id desc limit greatest(1,least(coalesce(p_limit,30),100)) offset greatest(coalesce(p_offset,0),0)) q;
 return v;
end $$;

grant execute on function public.talkzy_royal77_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_divine_jackpot_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_billionaire9_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_lucky777_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_royal_fruit_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_lucky_elephant_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_jungle_kingdom_get_history(uuid,integer,integer) to service_role;
grant execute on function public.talkzy_ruby_jackpot_get_history(uuid,integer,integer) to service_role;

-- Backfill 3 Patti and Crash Rocket history only after payout/round settlement.
do $$
declare r record;
begin
 for r in
   select b.*,g.daily_round_number,g.game_day,g.winning_seat,g.phase
   from public.talkzy_three_patti_bets b join public.talkzy_three_patti_rounds g on g.id=b.round_id
   where g.payout_settled
 loop
   perform public.talkzy_store_greedy_history('three_patti',r.user_id,r.id::text,r.created_at,
     jsonb_build_object('id',r.id,'seat',r.seat,'amount',r.amount,'created_at',r.created_at,
       'talkzy_three_patti_rounds',jsonb_build_object('daily_round_number',r.daily_round_number,
       'game_day',r.game_day,'winning_seat',r.winning_seat,'phase',r.phase)));
 end loop;
 for r in
   select b.*,g.round_number,g.daily_round_number,g.phase,g.crash_multiplier
   from public.talkzy_crash_rocket_bets b join public.talkzy_crash_rocket_rounds g on g.id=b.round_id
   where g.settled_at is not null
 loop
   perform public.talkzy_store_greedy_history('crash_rocket',r.user_id,r.id::text,r.created_at,
     jsonb_build_object('id',r.id,'round_id',r.round_id,'amount',r.amount,'created_at',r.created_at,
       'talkzy_crash_rocket_rounds',jsonb_build_object('round_number',r.round_number,
       'daily_round_number',r.daily_round_number,'phase',r.phase,'crash_multiplier',r.crash_multiplier)));
 end loop;
end;
$$;
