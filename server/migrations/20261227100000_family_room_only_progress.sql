-- Family progression is based on eligible gifts sent inside TALKZY rooms only.
-- Moment gifts continue to award their normal Wealth/Charm EXP, but do not add family EXP.
BEGIN;

DROP TRIGGER IF EXISTS talkzy_family_progress_moment_gift
  ON public.talkzy_moment_gifts;

WITH removed AS (
  DELETE FROM public.talkzy_family_gift_events
   WHERE source_type = 'talkzy_moment_gifts'
  RETURNING family_id, total_coins
), totals AS (
  SELECT family_id, SUM(total_coins)::BIGINT AS removed_coins
    FROM removed
   GROUP BY family_id
)
UPDATE public.talkzy_family_progress AS progress
   SET total_gold_coins = GREATEST(0, progress.total_gold_coins - totals.removed_coins),
       updated_at = now()
  FROM totals
 WHERE progress.family_id = totals.family_id;

COMMIT;
