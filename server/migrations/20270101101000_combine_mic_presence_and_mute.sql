BEGIN;

-- Keep self-mute presence validation and the mute update in one database
-- transaction/network round trip. Acquire the room lock first to preserve the
-- same advisory-lock-before-row-lock ordering as the underlying mute RPC.
CREATE OR REPLACE FUNCTION public.talkzy_set_mic_mute_with_presence(
  p_room_id uuid,
  p_user_id uuid,
  p_is_muted boolean
)
RETURNS public.talkzy_room_mic_seats
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_seat public.talkzy_room_mic_seats;
BEGIN
  IF p_room_id IS NULL OR p_user_id IS NULL OR p_is_muted IS NULL THEN
    RAISE EXCEPTION 'INVALID_MUTE_STATE' USING errcode = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_room_id::text, 0)
  );

  PERFORM public.talkzy_room_presence_ping_atomic(p_room_id, p_user_id);

  SELECT *
    INTO v_seat
    FROM public.talkzy_set_mic_mute_atomic(p_room_id, p_user_id, p_is_muted);

  RETURN v_seat;
END;
$function$;

REVOKE ALL ON FUNCTION public.talkzy_set_mic_mute_with_presence(uuid, uuid, boolean)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.talkzy_set_mic_mute_with_presence(uuid, uuid, boolean)
  TO service_role;

COMMIT;
