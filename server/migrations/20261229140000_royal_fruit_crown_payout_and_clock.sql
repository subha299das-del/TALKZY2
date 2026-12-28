-- Royal Fruit Crown: expose the current player's settled payout and restore
-- the shared one-second game clock on the Neon production database.
-- This is additive and preserves all existing rounds, bets, wallet rows and ledger entries.

CREATE OR REPLACE FUNCTION public.talkzy_royal_fruit_get_state_for_user(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SET search_path=''
AS $function$
DECLARE
  r public.talkzy_royal_fruit_rounds;
  bal bigint;
  my_bets jsonb;
  leaders jsonb;
  history jsonb;
  today_wins bigint;
  my_winning_amount bigint := 0;
  daily_round_number bigint;
  ist_day_start timestamptz;
BEGIN
  IF coalesce(auth.jwt()->>'role','') <> 'service_role' THEN
    RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED' USING errcode='42501';
  END IF;

  ist_day_start := ((now() AT TIME ZONE 'Asia/Kolkata')::date::timestamp AT TIME ZONE 'Asia/Kolkata');

  SELECT * INTO r
  FROM public.talkzy_royal_fruit_rounds
  WHERE phase IN ('betting','drawing','result')
  ORDER BY round_number DESC
  LIMIT 1;

  SELECT coalesce((SELECT w.balance FROM public.talkzy_wallets w WHERE w.user_id=p_user_id),0)
  INTO bal;

  SELECT coalesce(sum(l.amount),0)::bigint INTO today_wins
  FROM public.talkzy_coin_ledger l
  WHERE l.user_id=p_user_id
    AND l.event_type='fruit_crown_win'
    AND coalesce(l.game_event_at,l.created_at) >= ist_day_start
    AND l.amount > 0;

  -- Payouts are credited once when a round enters its five-second result phase.
  -- The round UUID is the ledger reference, so this reads the exact settled
  -- payout without recalculating it or risking a second wallet credit.
  SELECT coalesce(sum(l.amount),0)::bigint INTO my_winning_amount
  FROM public.talkzy_coin_ledger l
  WHERE l.user_id=p_user_id
    AND l.event_type='fruit_crown_win'
    AND l.reference_id=r.id
    AND l.amount > 0;

  SELECT greatest(count(*),1)::bigint INTO daily_round_number
  FROM public.talkzy_royal_fruit_rounds
  WHERE started_at >= ist_day_start;

  SELECT coalesce(jsonb_agg(jsonb_build_object('fruit',b.fruit,'amount',b.total) ORDER BY b.fruit),'[]'::jsonb)
  INTO my_bets
  FROM (
    SELECT fruit,sum(amount)::bigint total
    FROM public.talkzy_royal_fruit_bets
    WHERE round_id=r.id AND user_id=p_user_id
    GROUP BY fruit
  ) b;

  SELECT coalesce(jsonb_agg(x.item ORDER BY x.total DESC),'[]'::jsonb)
  INTO leaders
  FROM (
    SELECT
      jsonb_build_object(
        'user_id',b.user_id,
        'display_name',p.display_name,
        'avatar_url',p.avatar_url,
        'coins',sum(b.amount*CASE b.fruit
          WHEN 'apple' THEN 5 WHEN 'mango' THEN 5 WHEN 'orange' THEN 5
          WHEN 'grapes' THEN 40 WHEN 'watermelon' THEN 5 WHEN 'cherries' THEN 25
          WHEN 'pineapple' THEN 15 WHEN 'strawberry' THEN 10
          ELSE 0 END)
      ) item,
      sum(b.amount*CASE b.fruit
        WHEN 'apple' THEN 5 WHEN 'mango' THEN 5 WHEN 'orange' THEN 5
        WHEN 'grapes' THEN 40 WHEN 'watermelon' THEN 5 WHEN 'cherries' THEN 25
        WHEN 'pineapple' THEN 15 WHEN 'strawberry' THEN 10
        ELSE 0 END) total
    FROM public.talkzy_royal_fruit_bets b
    JOIN public.talkzy_profiles p ON p.id=b.user_id
    WHERE b.round_id=r.id AND b.fruit=r.winning_fruit
    GROUP BY b.user_id,p.display_name,p.avatar_url
    ORDER BY total DESC
    LIMIT 3
  ) x;

  SELECT coalesce(jsonb_agg(jsonb_build_object('fruit',h.winning_fruit) ORDER BY h.round_number DESC),'[]'::jsonb)
  INTO history
  FROM (
    SELECT winning_fruit,round_number
    FROM public.talkzy_royal_fruit_rounds
    WHERE phase IN ('result','completed') AND winning_fruit IS NOT NULL
    ORDER BY round_number DESC
    LIMIT 8
  ) h;

  RETURN jsonb_build_object(
    'round',CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object(
      'id',r.id,
      'number',daily_round_number,
      'phase',r.phase,
      'started_at',r.started_at,
      'bet_closes_at',r.bet_closes_at,
      'animation_ends_at',r.animation_ends_at,
      'result_ends_at',r.result_ends_at,
      'winning_fruit',r.winning_fruit
    ) END,
    'daily_round_number',daily_round_number,
    'today_wins',coalesce(today_wins,0),
    'my_winning_amount',coalesce(my_winning_amount,0),
    'balance',coalesce(bal,0),
    'my_bets',my_bets,
    'leaders',leaders,
    'history',history
  );
END
$function$;

REVOKE ALL ON FUNCTION public.talkzy_royal_fruit_get_state_for_user(uuid) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.talkzy_royal_fruit_get_state_for_user(uuid) TO service_role;

-- Neon requires cron.database_name to be set on the production compute before
-- pg_cron can be installed. The operator configures that setting and restarts
-- the compute; this migration then installs and schedules the unified dispatcher.
CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $scheduler$
DECLARE
  j record;
BEGIN
  FOR j IN SELECT jobid FROM cron.job WHERE jobname='talkzy-unified-game-clock'
  LOOP
    PERFORM cron.unschedule(j.jobid);
  END LOOP;

  PERFORM cron.schedule(
    'talkzy-unified-game-clock',
    '1 second',
    'SELECT public.talkzy_game_clock_dispatcher();'
  );
END
$scheduler$;
