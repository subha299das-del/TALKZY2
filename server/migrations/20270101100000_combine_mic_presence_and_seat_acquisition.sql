BEGIN;

-- Combine presence refresh and seat acquisition into one database transaction
-- and one network round trip. Acquire the room advisory lock first so the lock
-- order matches talkzy_take_mic_seat and avoids row/advisory lock inversion.
CREATE OR REPLACE FUNCTION public.talkzy_take_mic_seat_with_presence(
  p_room_id uuid,
  p_seat_number integer,
  p_user_id uuid
)
RETURNS public.talkzy_room_mic_seats
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_seat public.talkzy_room_mic_seats;
BEGIN
  IF p_room_id IS NULL OR p_user_id IS NULL THEN
    RAISE EXCEPTION 'ROOM_AND_USER_REQUIRED' USING errcode = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_room_id::text, 0)
  );

  PERFORM public.talkzy_room_presence_ping_atomic(p_room_id, p_user_id);

  SELECT *
    INTO v_seat
    FROM public.talkzy_take_mic_seat(p_room_id, p_seat_number, p_user_id);

  RETURN v_seat;
END;
$function$;

REVOKE ALL ON FUNCTION public.talkzy_take_mic_seat_with_presence(uuid, integer, uuid)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.talkzy_take_mic_seat_with_presence(uuid, integer, uuid)
  TO service_role;

COMMIT;
