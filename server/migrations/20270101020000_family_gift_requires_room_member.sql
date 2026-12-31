-- Family points follow the gift sender's own family, while preserving the
-- existing rule that room tourists do not earn family progress.
CREATE OR REPLACE FUNCTION public.talkzy_accrue_family_gift_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_family_id BIGINT;
  v_event_id BIGINT;
BEGIN
  SELECT f.family_id
    INTO v_family_id
    FROM public.talkzy_families AS f
    LEFT JOIN public.talkzy_family_members AS fm
      ON fm.family_id = f.family_id
     AND fm.user_id = NEW.sender_id
     AND fm.role IN ('owner','admin','member')
   WHERE (f.owner_id = NEW.sender_id OR fm.user_id = NEW.sender_id)
     AND EXISTS (
       SELECT 1
         FROM public.talkzy_room_presence AS presence
        WHERE presence.room_id = NEW.room_id
          AND presence.user_id = NEW.sender_id
          AND presence.presence_role IN ('owner','admin','member')
     )
   ORDER BY f.family_id
   LIMIT 1;

  IF v_family_id IS NOT NULL THEN
    INSERT INTO public.talkzy_family_gift_events
      (family_id, sender_id, source_type, source_id, total_coins)
    VALUES
      (v_family_id, NEW.sender_id, TG_TABLE_NAME, NEW.id, NEW.total_coins)
    ON CONFLICT (source_type, source_id) DO NOTHING
    RETURNING id INTO v_event_id;

    IF v_event_id IS NOT NULL THEN
      INSERT INTO public.talkzy_family_progress
        (family_id, total_gold_coins, updated_at)
      VALUES
        (v_family_id, NEW.total_coins, now())
      ON CONFLICT (family_id) DO UPDATE
        SET total_gold_coins =
              public.talkzy_family_progress.total_gold_coins + EXCLUDED.total_gold_coins,
            updated_at = now();
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.talkzy_accrue_family_gift_progress() FROM PUBLIC;
