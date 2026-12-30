BEGIN;

-- Send the same gift quantity to every currently occupied microphone seat.
-- The nested per-recipient sends share this transaction: if any recipient fails
-- validation or the sender cannot cover the full total, every debit and gift
-- record rolls back together.
CREATE OR REPLACE FUNCTION public.talkzy_room_gift_send_to_mics(
  p_room_id uuid,
  p_user_id uuid,
  p_recipient_ids uuid[],
  p_gift_name text,
  p_quantity integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_recipient_id uuid;
  v_count integer;
  v_result jsonb;
  v_last_result jsonb;
  v_results jsonb := '[]'::jsonb;
BEGIN
  IF coalesce(auth.jwt()->>'role', '') <> 'service_role' THEN
    RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED' USING errcode = '42501';
  END IF;

  IF p_room_id IS NULL OR p_user_id IS NULL
     OR p_recipient_ids IS NULL OR cardinality(p_recipient_ids) < 1
     OR cardinality(p_recipient_ids) > 17
     OR p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 7777
     OR p_gift_name IS NULL OR p_gift_name NOT IN ('Rose','Heart','Diamond','Cake','Guitar','Crown','Car','Gift Box') THEN
    RAISE EXCEPTION 'INVALID_GIFT';
  END IF;

  SELECT count(DISTINCT recipient_id)
    INTO v_count
    FROM unnest(p_recipient_ids) AS recipients(recipient_id);

  IF v_count <> cardinality(p_recipient_ids) THEN
    RAISE EXCEPTION 'INVALID_GIFT';
  END IF;

  FOREACH v_recipient_id IN ARRAY p_recipient_ids LOOP
    IF v_recipient_id = p_user_id OR NOT EXISTS (
      SELECT 1
        FROM public.talkzy_room_mic_seats
       WHERE room_id = p_room_id AND user_id = v_recipient_id
    ) THEN
      RAISE EXCEPTION 'MIC_RECIPIENT_NOT_SEATED';
    END IF;

    v_result := public.talkzy_room_gift_send(
      p_room_id, p_user_id, v_recipient_id, p_gift_name, p_quantity
    );
    v_last_result := v_result;
    v_results := v_results || jsonb_build_array(
      jsonb_build_object('recipient_id', v_recipient_id, 'result', v_result)
    );
  END LOOP;

  RETURN jsonb_build_object(
    'balance', v_last_result->'balance',
    'gift_total', (v_last_result->>'gift_total')::bigint * cardinality(p_recipient_ids),
    'current_level', v_last_result->'current_level',
    'level_progress', v_last_result->'level_progress',
    'daily_gift_total', v_last_result->'daily_gift_total',
    'target', v_last_result->'target',
    'launch_sequence', v_last_result->'launch_sequence',
    'recipients', v_results
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.talkzy_room_gift_send_to_mics(uuid, uuid, uuid[], text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.talkzy_room_gift_send_to_mics(uuid, uuid, uuid[], text, integer) TO service_role;

COMMIT;
