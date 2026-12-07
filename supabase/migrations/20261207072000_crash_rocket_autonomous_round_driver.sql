-- Drive Crash Rocket rounds continuously from PostgreSQL, independent of app traffic.
-- The driver advances the shared round clock, locks the provisional result at flight
-- start through the existing trigger, and starts the next round after settlement.
create or replace function public.talkzy_crash_rocket_autonomous_tick()
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_now timestamptz := clock_timestamp();
  v_active public.talkzy_crash_rocket_rounds;
  v_settings public.talkzy_crash_rocket_settings;
  v_advanced jsonb;
  v_started jsonb;
  v_multiplier numeric;
  v_flight_seconds numeric;
begin
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_crash_rocket_global_round'));

  select * into v_active
  from public.talkzy_crash_rocket_rounds
  where phase not in ('completed','blocked')
  order by round_number desc
  limit 1
  for update;

  if found then
    v_multiplier := case
      when v_active.phase = 'betting' then 1
      else least(
        coalesce(v_active.crash_multiplier, 1),
        round(
          power(1.06::double precision,
            greatest(0, extract(epoch from (v_now - v_active.flight_started_at)))
          ) * 100
        ) / 100
      )
    end;

    v_advanced := public.talkzy_crash_rocket_record_second(v_active.id, v_multiplier);
    if v_advanced->>'phase' <> 'completed' then
      return v_advanced;
    end if;
  end if;

  select * into v_settings
  from public.talkzy_crash_rocket_settings
  where singleton = true;

  if not found or not coalesce(v_settings.enabled, false) or v_settings.result_criteria is null then
    return jsonb_build_object('created', false, 'reason', 'rounds_disabled_or_unconfigured');
  end if;

  v_flight_seconds := ln(30::numeric) / ln(1.06::numeric);
  v_started := public.talkzy_crash_rocket_start_round(30, v_flight_seconds);

  if v_started->>'round_id' is null then
    return v_started;
  end if;

  v_advanced := public.talkzy_crash_rocket_record_second((v_started->>'round_id')::uuid, 1);
  return jsonb_build_object('created', true, 'start', v_started, 'round', v_advanced);
end
$function$;

revoke all on function public.talkzy_crash_rocket_autonomous_tick() from public, anon, authenticated, service_role;
grant execute on function public.talkzy_crash_rocket_autonomous_tick() to postgres;

select cron.schedule(
  'crash-rocket-autonomous-round-driver',
  '1 second',
  'select public.talkzy_crash_rocket_autonomous_tick();'
);
