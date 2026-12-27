-- Prevent the autonomous Crash Rocket clock from overflowing when it
-- recovers a round whose result phase was left stale for a long period.
-- The multiplier is capped at the maximum configured flight window, and
-- completed/crashed rounds use their already-locked server result.

CREATE OR REPLACE FUNCTION public.talkzy_crash_rocket_autonomous_tick()
RETURNS jsonb
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_active public.talkzy_crash_rocket_rounds;
  v_settings public.talkzy_crash_rocket_settings;
  v_advanced jsonb;
  v_started jsonb;
  v_multiplier numeric;
  v_elapsed numeric;
  v_flight_seconds numeric;
BEGIN
  PERFORM pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_crash_rocket_global_round'));

  SELECT * INTO v_active
  FROM public.talkzy_crash_rocket_rounds
  WHERE phase NOT IN ('completed','blocked')
  ORDER BY round_number DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND THEN
    v_elapsed := greatest(0, extract(epoch FROM (v_now - v_active.flight_started_at)));
    v_multiplier := CASE
      WHEN v_active.phase = 'betting' OR v_elapsed < 1 THEN 0
      WHEN v_active.phase IN ('crashing','result')
        OR (v_active.crashed_at IS NOT NULL AND v_now >= v_active.crashed_at)
        THEN coalesce(v_active.crash_multiplier, 1)
      ELSE least(
        coalesce(v_active.crash_multiplier, 1),
        round(power(1.06::double precision, least(v_elapsed, 60::numeric)) * 100) / 100
      )
    END;

    v_advanced := public.talkzy_crash_rocket_record_second(v_active.id, v_multiplier);
    IF v_advanced->>'phase' <> 'completed' THEN
      RETURN v_advanced;
    END IF;
  END IF;

  SELECT * INTO v_settings
  FROM public.talkzy_crash_rocket_settings
  WHERE singleton = true;

  IF NOT FOUND OR NOT coalesce(v_settings.enabled, false) OR v_settings.result_criteria IS NULL THEN
    RETURN jsonb_build_object('created', false, 'reason', 'rounds_disabled_or_unconfigured');
  END IF;

  v_flight_seconds := ln(30::numeric) / ln(1.06::numeric);
  v_started := public.talkzy_crash_rocket_start_round(30, v_flight_seconds);

  IF v_started->>'round_id' IS NULL THEN
    RETURN v_started;
  END IF;

  v_advanced := public.talkzy_crash_rocket_record_second((v_started->>'round_id')::uuid, 0);
  RETURN jsonb_build_object('created', true, 'start', v_started, 'round', v_advanced);
END;
$$;
