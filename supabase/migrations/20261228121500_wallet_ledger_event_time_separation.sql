-- Keep financial posting time separate from scheduled game-result time.
-- created_at is the real wallet-ledger insertion time. game_event_at preserves
-- the scheduled result time used by daily game leaderboards.
ALTER TABLE public.talkzy_coin_ledger
  ALTER COLUMN created_at SET DEFAULT clock_timestamp();

ALTER TABLE public.talkzy_coin_ledger
  ADD COLUMN IF NOT EXISTS game_event_at timestamptz;

-- Preserve the old scheduled-result timestamps as game metadata.
UPDATE public.talkzy_coin_ledger
SET game_event_at=created_at
WHERE event_type IN ('fruit_crown_win','jungle_kingdom_win','lucky_elephant_win')
  AND game_event_at IS NULL;

CREATE OR REPLACE FUNCTION public.talkzy_royal_fruit_stamp_payout_time()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE v_result_at timestamptz;
BEGIN
  IF NEW.event_type='fruit_crown_win' AND NEW.reference_id IS NOT NULL THEN
    SELECT r.started_at+interval '47 seconds' INTO v_result_at
    FROM public.talkzy_royal_fruit_rounds r WHERE r.id=NEW.reference_id;
    IF v_result_at IS NOT NULL THEN NEW.game_event_at:=v_result_at; END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.talkzy_jungle_kingdom_stamp_payout_time()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE v_result_at timestamptz;
BEGIN
  IF NEW.event_type='jungle_kingdom_win' AND NEW.reference_id IS NOT NULL THEN
    SELECT r.started_at+interval '47 seconds' INTO v_result_at
    FROM public.talkzy_jungle_kingdom_rounds r WHERE r.id=NEW.reference_id;
    IF v_result_at IS NOT NULL THEN NEW.game_event_at:=v_result_at; END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.talkzy_lucky_elephant_stamp_payout_time()
RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE v_result_at timestamptz;
BEGIN
  IF NEW.event_type='lucky_elephant_win' AND NEW.reference_id IS NOT NULL THEN
    SELECT r.started_at+interval '47 seconds' INTO v_result_at
    FROM public.talkzy_lucky_elephant_rounds r WHERE r.id=NEW.reference_id;
    IF v_result_at IS NOT NULL THEN NEW.game_event_at:=v_result_at; END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Keep daily totals and winner rankings based on the round-result timestamp,
-- while wallet history uses the actual posting timestamp.
DO $$
DECLARE r record; v_definition text;
BEGIN
  FOR r IN
    SELECT p.oid FROM pg_proc p
    JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname='public'
      AND p.proname IN (
        'talkzy_royal_fruit_get_state_for_user',
        'talkzy_royal_fruit_get_daily_top_winners',
        'talkzy_jungle_kingdom_get_state',
        'talkzy_jungle_kingdom_get_daily_top_winners',
        'talkzy_lucky_elephant_get_state',
        'talkzy_lucky_elephant_get_daily_top_winners'
      )
  LOOP
    v_definition:=pg_get_functiondef(r.oid);
    v_definition:=replace(v_definition,'l.created_at','coalesce(l.game_event_at,l.created_at)');
    v_definition:=replace(v_definition,'created_at>=v_ist_day_start','coalesce(game_event_at,created_at)>=v_ist_day_start');
    EXECUTE v_definition;
  END LOOP;
END;
$$;
