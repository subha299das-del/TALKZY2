-- Run the automatic-round games from a trusted database scheduler.
-- Each game keeps its own clock and configured round durations.
create or replace function public.talkzy_lucky_elephant_cron_tick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  return public.talkzy_lucky_elephant_advance_round();
end;
$function$;

create or replace function public.talkzy_jungle_kingdom_cron_tick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  return public.talkzy_jungle_kingdom_advance_round();
end;
$function$;

create or replace function public.talkzy_ruby_jackpot_cron_tick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  return public.talkzy_ruby_jackpot_advance_round();
end;
$function$;

-- These scheduler entry points are database-owned, not public API endpoints.
revoke all on function public.talkzy_lucky_elephant_cron_tick() from public, anon, authenticated;
revoke all on function public.talkzy_jungle_kingdom_cron_tick() from public, anon, authenticated;
revoke all on function public.talkzy_ruby_jackpot_cron_tick() from public, anon, authenticated;
grant execute on function public.talkzy_lucky_elephant_cron_tick() to postgres;
grant execute on function public.talkzy_jungle_kingdom_cron_tick() to postgres;
grant execute on function public.talkzy_ruby_jackpot_cron_tick() to postgres;

-- Recreate only these three named jobs; leave all existing TALKZY cron jobs intact.
do $block$
declare
  v_job record;
begin
  for v_job in
    select jobid from cron.job
    where jobname in (
      'lucky-elephant-global-round-clock',
      'jungle-kingdom-global-round-clock',
      'ruby-jackpot-global-round-clock'
    )
  loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$block$;

select cron.schedule(
  'lucky-elephant-global-round-clock',
  '1 second',
  'select public.talkzy_lucky_elephant_cron_tick();'
);

select cron.schedule(
  'jungle-kingdom-global-round-clock',
  '1 second',
  'select public.talkzy_jungle_kingdom_cron_tick();'
);

select cron.schedule(
  'ruby-jackpot-global-round-clock',
  '1 second',
  'select public.talkzy_ruby_jackpot_cron_tick();'
);
