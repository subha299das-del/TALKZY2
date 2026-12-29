-- Keep Three Patti rounds advancing independently of the Render web-service process.
-- The cron tick is SECURITY DEFINER, owned by talkzy_owner, and sets the service_role
-- claim internally before calling the server-authoritative round transition function.

DO $schedule$
DECLARE
  v_job record;
BEGIN
  FOR v_job IN
    SELECT jobid FROM cron.job WHERE jobname='talkzy-three-patti-clock'
  LOOP
    PERFORM cron.unschedule(v_job.jobid);
  END LOOP;

  PERFORM cron.schedule(
    'talkzy-three-patti-clock',
    '1 second',
    'SELECT public.talkzy_three_patti_cron_tick();'
  );
END
$schedule$;

-- Catch up any stale phase transitions immediately; payout logic remains in the
-- existing locked, server-authoritative function.
SELECT public.talkzy_three_patti_cron_tick();

DO $verify$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname='talkzy-three-patti-clock'
      AND active
      AND schedule='1 second'
  ) THEN RAISE EXCEPTION 'THREE_PATTI_CLOCK_CRON_NOT_ACTIVE'; END IF;
END
$verify$;
