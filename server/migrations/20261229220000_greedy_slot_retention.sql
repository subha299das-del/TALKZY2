-- Bound shared per-second result-slot storage without touching spin/history records.
-- Royal 77 and Billionaire 9 slots referenced by real spins are retained.
-- Divine Jackpot spins persist their own reels and do not reference slot rows.

CREATE OR REPLACE FUNCTION public.talkzy_royal77_prune_unused_slots()
RETURNS bigint
LANGUAGE plpgsql
SET search_path=''
AS $function$
DECLARE
  v_deleted bigint;
BEGIN
  DELETE FROM public.talkzy_royal77_slots slot
  WHERE slot.created_at < now() - interval '5 minutes'
    AND NOT EXISTS (
      SELECT 1 FROM public.talkzy_royal77_spins spin
      WHERE spin.slot_id = slot.id
    );
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$function$;

CREATE OR REPLACE FUNCTION public.talkzy_divine_jackpot_prune_old_slots()
RETURNS bigint
LANGUAGE plpgsql
SET search_path=''
AS $function$
DECLARE
  v_deleted bigint;
BEGIN
  DELETE FROM public.talkzy_divine_jackpot_slots
  WHERE created_at < now() - interval '5 minutes';
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$function$;

CREATE OR REPLACE FUNCTION public.talkzy_billionaire9_prune_unused_slots()
RETURNS bigint
LANGUAGE plpgsql
SET search_path=''
AS $function$
DECLARE
  v_deleted bigint;
BEGIN
  DELETE FROM public.talkzy_billionaire9_slots slot
  WHERE slot.created_at < now() - interval '5 minutes'
    AND NOT EXISTS (
      SELECT 1 FROM public.talkzy_billionaire9_spins spin
      WHERE spin.slot_id = slot.id
    );
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$function$;

REVOKE ALL ON FUNCTION public.talkzy_royal77_prune_unused_slots() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.talkzy_divine_jackpot_prune_old_slots() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.talkzy_billionaire9_prune_unused_slots() FROM PUBLIC;

DO $schedule$
DECLARE
  v_job record;
BEGIN
  FOR v_job IN
    SELECT jobid FROM cron.job
    WHERE jobname IN (
      'talkzy-royal77-slot-cleanup',
      'talkzy-divine-jackpot-slot-cleanup',
      'talkzy-billionaire9-slot-cleanup'
    )
  LOOP
    PERFORM cron.unschedule(v_job.jobid);
  END LOOP;

  PERFORM cron.schedule(
    'talkzy-royal77-slot-cleanup',
    '*/10 * * * *',
    'SELECT public.talkzy_royal77_prune_unused_slots();'
  );
  PERFORM cron.schedule(
    'talkzy-divine-jackpot-slot-cleanup',
    '*/10 * * * *',
    'SELECT public.talkzy_divine_jackpot_prune_old_slots();'
  );
  PERFORM cron.schedule(
    'talkzy-billionaire9-slot-cleanup',
    '*/10 * * * *',
    'SELECT public.talkzy_billionaire9_prune_unused_slots();'
  );
END;
$schedule$;

-- Initial cleanup removes only old unreferenced result slots.
SELECT public.talkzy_royal77_prune_unused_slots();
SELECT public.talkzy_divine_jackpot_prune_old_slots();
SELECT public.talkzy_billionaire9_prune_unused_slots();

DO $verify$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.talkzy_royal77_spins spin
    LEFT JOIN public.talkzy_royal77_slots slot ON slot.id=spin.slot_id
    WHERE slot.id IS NULL
  ) THEN RAISE EXCEPTION 'ROYAL77_REFERENCED_SLOT_REMOVED'; END IF;

  IF EXISTS (
    SELECT 1 FROM public.talkzy_billionaire9_spins spin
    LEFT JOIN public.talkzy_billionaire9_slots slot ON slot.id=spin.slot_id
    WHERE slot.id IS NULL
  ) THEN RAISE EXCEPTION 'BILLIONAIRE9_REFERENCED_SLOT_REMOVED'; END IF;
END
$verify$;
