-- Refresh provisional outcomes once per second; lock the latest result at spin start.
alter table public.talkzy_royal_fruit_rounds
  add column if not exists provisional_fruit text,
  add column if not exists result_locked_at timestamptz;
alter table public.talkzy_lucky_elephant_rounds
  add column if not exists provisional_food text,
  add column if not exists result_locked_at timestamptz;
alter table public.talkzy_jungle_kingdom_rounds
  add column if not exists provisional_animal text,
  add column if not exists result_locked_at timestamptz;
alter table public.talkzy_ruby_jackpot_rounds
  add column if not exists provisional_symbol text,
  add column if not exists result_locked_at timestamptz;

create or replace function public.talkzy_lock_automatic_greedy_result()
returns trigger language plpgsql set search_path=''
as $$
declare v_choice text;
begin
 if tg_table_name='talkzy_royal_fruit_rounds' then
  if old.phase='betting' and new.phase='drawing' and new.winning_fruit is null then
   new.winning_fruit:=coalesce(new.forced_fruit,new.provisional_fruit,'apple');
   new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_fruit:=old.winning_fruit; end if;
 elsif tg_table_name='talkzy_lucky_elephant_rounds' then
  if old.phase='betting' and new.phase='drawing' and new.winning_food is null then
   select pending_special_result into v_choice from public.talkzy_lucky_elephant_clock where singleton=true for update;
   new.winning_food:=coalesce(v_choice,new.provisional_food,'Apple');
   if v_choice is not null then update public.talkzy_lucky_elephant_clock set pending_special_result=null where singleton=true; end if;
   new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_food:=old.winning_food; end if;
 elsif tg_table_name='talkzy_jungle_kingdom_rounds' then
  if old.phase='betting' and new.phase='drawing' and new.winning_animal is null then
   select pending_special_result into v_choice from public.talkzy_jungle_kingdom_clock where singleton=true for update;
   new.winning_animal:=coalesce(v_choice,new.provisional_animal,'Lion');
   if v_choice is not null then update public.talkzy_jungle_kingdom_clock set pending_special_result=null where singleton=true; end if;
   new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_animal:=old.winning_animal; end if;
 elsif tg_table_name='talkzy_ruby_jackpot_rounds' then
  if old.phase='betting' and new.phase='drawing' then
   new.winning_symbol:=coalesce(new.provisional_symbol,new.winning_symbol);
   new.result_locked_at:=clock_timestamp();
  end if;
  if old.phase in ('drawing','result','completed') then new.winning_symbol:=old.winning_symbol; end if;
 end if;
 return new;
end $$;

drop trigger if exists talkzy_royal_fruit_result_lock on public.talkzy_royal_fruit_rounds;
create trigger talkzy_royal_fruit_result_lock before update on public.talkzy_royal_fruit_rounds for each row execute function public.talkzy_lock_automatic_greedy_result();
drop trigger if exists talkzy_lucky_elephant_result_lock on public.talkzy_lucky_elephant_rounds;
create trigger talkzy_lucky_elephant_result_lock before update on public.talkzy_lucky_elephant_rounds for each row execute function public.talkzy_lock_automatic_greedy_result();
drop trigger if exists talkzy_jungle_kingdom_result_lock on public.talkzy_jungle_kingdom_rounds;
create trigger talkzy_jungle_kingdom_result_lock before update on public.talkzy_jungle_kingdom_rounds for each row execute function public.talkzy_lock_automatic_greedy_result();
drop trigger if exists talkzy_ruby_jackpot_result_lock on public.talkzy_ruby_jackpot_rounds;
create trigger talkzy_ruby_jackpot_result_lock before update on public.talkzy_ruby_jackpot_rounds for each row execute function public.talkzy_lock_automatic_greedy_result();

create or replace function public.talkzy_automatic_greedy_provisional_tick()
returns jsonb language plpgsql security definer set search_path=''
as $$
declare v_now timestamptz:=clock_timestamp(); v_rf bigint; v_le bigint; v_jk bigint; v_rj bigint;
begin
 update public.talkzy_royal_fruit_rounds set provisional_fruit=(array['apple','mango','orange','grapes','watermelon','cherries','pineapple','strawberry'])[1+floor(random()*8)::int] where phase='betting' and bet_closes_at>v_now;
 get diagnostics v_rf=row_count;
 update public.talkzy_lucky_elephant_rounds set provisional_food=(array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int] where phase='betting' and bet_closes_at>v_now;
 get diagnostics v_le=row_count;
 update public.talkzy_jungle_kingdom_rounds set provisional_animal=(array['Lion','Rabbit','Monkey','Tiger','Sheep','Bear','Wolf','Horse'])[1+floor(random()*8)::int] where phase='betting' and bet_closes_at>v_now;
 get diagnostics v_jk=row_count;
 update public.talkzy_ruby_jackpot_rounds set provisional_symbol=(array['🍉','🥭','🍉','🥭','🍉','🥭','🍉','🥭','77'])[1+floor(random()*9)::int] where phase='betting' and bet_closes_at>v_now;
 get diagnostics v_rj=row_count;
 return jsonb_build_object('royal_fruit',v_rf,'lucky_elephant',v_le,'jungle_kingdom',v_jk,'ruby_jackpot',v_rj,'ticked_at',v_now);
end $$;
revoke all on function public.talkzy_automatic_greedy_provisional_tick() from public,anon,authenticated;
grant execute on function public.talkzy_automatic_greedy_provisional_tick() to postgres;

do $$
declare d text; j record;
begin
 select pg_get_functiondef('public.talkzy_lucky_elephant_advance_round()'::regprocedure) into d;
 d:=replace(d,'if v_winner is not null and v_old_phase not in (''result'',''completed'') then','if v_winner is not null and v_elapsed>=47 and v_old_phase not in (''result'',''completed'') then');
 execute d;
 select pg_get_functiondef('public.talkzy_jungle_kingdom_advance_round()'::regprocedure) into d;
 d:=replace(d,'if v_winner is not null and v_old_phase not in (''result'',''completed'') then','if v_winner is not null and v_elapsed>=47 and v_old_phase not in (''result'',''completed'') then');
 execute d;
 for j in select jobid from cron.job where jobname='automatic-greedy-provisional-results' loop perform cron.unschedule(j.jobid); end loop;
 perform cron.schedule('automatic-greedy-provisional-results','1 second','select public.talkzy_automatic_greedy_provisional_tick();');
end $$;
