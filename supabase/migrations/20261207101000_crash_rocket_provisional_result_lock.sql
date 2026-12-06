-- Crash Rocket refreshes a provisional crash point every second during betting.
-- The trusted round driver uses a safe placeholder so the phase transition to flight
-- happens at betting close; this trigger locks the latest provisional point then.
alter table public.talkzy_crash_rocket_rounds
 add column if not exists provisional_crash_multiplier numeric(12,2),
 add column if not exists outcome_locked_at timestamptz;

create or replace function public.talkzy_crash_rocket_lock_provisional()
returns trigger language plpgsql set search_path=''
as $$
declare v_flight numeric;
begin
 if old.phase='betting' and new.phase='flying' and old.outcome_locked_at is null then
  new.crash_multiplier:=greatest(1.00,least(30.00,coalesce(old.provisional_crash_multiplier,old.crash_multiplier,1.00)));
  v_flight:=greatest(0.1,ln(new.crash_multiplier::double precision)/ln(1.06::double precision));
  new.flight_started_at:=new.betting_closes_at;
  new.crashed_at:=new.betting_closes_at+make_interval(secs=>v_flight);
  new.result_ends_at:=new.betting_closes_at+make_interval(secs=>v_flight+5);
  new.outcome_locked_at:=clock_timestamp();
  new.result_locked_at:=clock_timestamp();
 end if;
 if old.outcome_locked_at is not null then
  new.crash_multiplier:=old.crash_multiplier; new.crashed_at:=old.crashed_at;
  new.result_ends_at:=old.result_ends_at; new.outcome_locked_at:=old.outcome_locked_at;
 end if;
 return new;
end $$;
drop trigger if exists talkzy_crash_rocket_lock_provisional on public.talkzy_crash_rocket_rounds;
create trigger talkzy_crash_rocket_lock_provisional before update on public.talkzy_crash_rocket_rounds
for each row execute function public.talkzy_crash_rocket_lock_provisional();

create or replace function public.talkzy_crash_rocket_provisional_tick()
returns bigint language plpgsql security definer set search_path=''
as $$
declare v_now timestamptz:=clock_timestamp(); v_count bigint;
begin
 update public.talkzy_crash_rocket_rounds
 set provisional_crash_multiplier=(floor(random()*2901+100)::numeric/100)
 where phase='betting' and betting_closes_at>v_now;
 get diagnostics v_count=row_count; return v_count;
end $$;
revoke all on function public.talkzy_crash_rocket_provisional_tick() from public,anon,authenticated;
grant execute on function public.talkzy_crash_rocket_provisional_tick() to postgres;
do $$ declare j record; begin
 for j in select jobid from cron.job where jobname='crash-rocket-provisional-result-tick' loop perform cron.unschedule(j.jobid); end loop;
 perform cron.schedule('crash-rocket-provisional-result-tick','1 second','select public.talkzy_crash_rocket_provisional_tick();');
end $$;
