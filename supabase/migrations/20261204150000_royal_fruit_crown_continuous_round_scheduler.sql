-- Royal Fruit Crown: advance the shared 52-second round clock continuously,
-- independent of player requests or the Render process.
-- The current state API already returns the latest 8 completed winning fruits.

create or replace function public.talkzy_royal_fruit_cron_tick()
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_result jsonb;
begin
  -- The advance function is intentionally restricted to service_role.
  -- Set the equivalent JWT claim only inside this trusted database-owned
  -- SECURITY DEFINER scheduler wrapper.
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  v_result := public.talkzy_royal_fruit_advance_round();
  return v_result;
end;
$$;

revoke all on function public.talkzy_royal_fruit_cron_tick() from public, anon, authenticated;
grant execute on function public.talkzy_royal_fruit_cron_tick() to postgres;

do $$
declare
  v_job record;
begin
  for v_job in
    select jobid from cron.job where jobname='royal-fruit-crown-global-round-clock'
  loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$$;

select cron.schedule(
  'royal-fruit-crown-global-round-clock',
  '1 second',
  'select public.talkzy_royal_fruit_cron_tick();'
);
