-- If a scheduler tick crosses the entire spin window, still lock the last
-- per-second provisional result on the first observed post-betting phase.
create or replace function public.talkzy_lock_automatic_greedy_result()
returns trigger language plpgsql set search_path=''
as $$
declare v_choice text;
begin
 if tg_table_name='talkzy_royal_fruit_rounds' then
  if old.phase='betting' and new.phase in ('drawing','result','completed') and new.winning_fruit is null then
   new.winning_fruit:=coalesce(new.forced_fruit,new.provisional_fruit,'apple'); new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_fruit:=old.winning_fruit; end if;
 elsif tg_table_name='talkzy_lucky_elephant_rounds' then
  if old.phase='betting' and new.phase in ('drawing','result','completed') and new.winning_food is null then
   select pending_special_result into v_choice from public.talkzy_lucky_elephant_clock where singleton=true for update;
   new.winning_food:=coalesce(v_choice,new.provisional_food,'Apple');
   if v_choice is not null then update public.talkzy_lucky_elephant_clock set pending_special_result=null where singleton=true; end if;
   new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_food:=old.winning_food; end if;
 elsif tg_table_name='talkzy_jungle_kingdom_rounds' then
  if old.phase='betting' and new.phase in ('drawing','result','completed') and new.winning_animal is null then
   select pending_special_result into v_choice from public.talkzy_jungle_kingdom_clock where singleton=true for update;
   new.winning_animal:=coalesce(v_choice,new.provisional_animal,'Lion');
   if v_choice is not null then update public.talkzy_jungle_kingdom_clock set pending_special_result=null where singleton=true; end if;
   new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_animal:=old.winning_animal; end if;
 elsif tg_table_name='talkzy_ruby_jackpot_rounds' then
  if old.phase='betting' and new.phase in ('drawing','result','completed') then
   new.winning_symbol:=coalesce(new.provisional_symbol,new.winning_symbol); new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_symbol:=old.winning_symbol; end if;
 end if;
 return new;
end $$;

create or replace function public.talkzy_crash_rocket_lock_provisional()
returns trigger language plpgsql set search_path=''
as $$
declare v_flight numeric;
begin
 if old.phase='betting' and new.phase in ('flying','crashing','result','completed') and old.outcome_locked_at is null then
  new.crash_multiplier:=greatest(1.00,least(30.00,coalesce(old.provisional_crash_multiplier,old.crash_multiplier,1.00)));
  v_flight:=greatest(0.1,ln(new.crash_multiplier::double precision)/ln(1.06::double precision));
  new.flight_started_at:=new.betting_closes_at;
  new.crashed_at:=new.betting_closes_at+make_interval(secs=>v_flight);
  new.result_ends_at:=new.betting_closes_at+make_interval(secs=>v_flight+5);
  new.outcome_locked_at:=clock_timestamp(); new.result_locked_at:=clock_timestamp();
 end if;
 if old.outcome_locked_at is not null then
  new.crash_multiplier:=old.crash_multiplier; new.crashed_at:=old.crashed_at;
  new.result_ends_at:=old.result_ends_at; new.outcome_locked_at:=old.outcome_locked_at;
 end if;
 return new;
end $$;
