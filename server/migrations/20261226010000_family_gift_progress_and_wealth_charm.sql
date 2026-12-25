-- Family shared Gold progress for gifts sent anywhere in TALKZY.
-- Existing Neon Wealth/Charm triggers already award sender and recipient EXP
-- from room and Moment gifts using the 1 EXP / 10 Gold and 1 EXP / 30 Gold rules.

CREATE TABLE IF NOT EXISTS public.talkzy_family_progress (
  family_id BIGINT PRIMARY KEY REFERENCES public.talkzy_families(family_id) ON DELETE CASCADE,
  total_gold_coins BIGINT NOT NULL DEFAULT 0 CHECK (total_gold_coins >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.talkzy_family_gift_events (
  id BIGSERIAL PRIMARY KEY,
  family_id BIGINT NOT NULL REFERENCES public.talkzy_families(family_id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE RESTRICT,
  source_type TEXT NOT NULL CHECK (source_type IN ('talkzy_room_gift_transactions','talkzy_moment_gifts')),
  source_id UUID NOT NULL,
  total_coins BIGINT NOT NULL CHECK (total_coins > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source_type, source_id)
);

CREATE OR REPLACE FUNCTION public.talkzy_accrue_family_gift_progress()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_family_id BIGINT;
  v_event_id BIGINT;
BEGIN
  -- Membership role is checked at the time of the gift. The gift location
  -- does not matter: rooms and Moments both contribute to family progress.
  SELECT family_id INTO v_family_id
    FROM public.talkzy_family_members
   WHERE user_id=NEW.sender_id AND role IN ('owner','admin','member')
   LIMIT 1;

  IF v_family_id IS NOT NULL THEN
    INSERT INTO public.talkzy_family_gift_events
      (family_id,sender_id,source_type,source_id,total_coins)
    VALUES(v_family_id,NEW.sender_id,TG_TABLE_NAME,NEW.id,NEW.total_coins)
    ON CONFLICT(source_type,source_id) DO NOTHING
    RETURNING id INTO v_event_id;

    IF v_event_id IS NOT NULL THEN
      INSERT INTO public.talkzy_family_progress(family_id,total_gold_coins,updated_at)
      VALUES(v_family_id,NEW.total_coins,now())
      ON CONFLICT(family_id) DO UPDATE
        SET total_gold_coins=public.talkzy_family_progress.total_gold_coins+EXCLUDED.total_gold_coins,
            updated_at=now();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS talkzy_family_progress_room_gift ON public.talkzy_room_gift_transactions;
CREATE TRIGGER talkzy_family_progress_room_gift
AFTER INSERT ON public.talkzy_room_gift_transactions
FOR EACH ROW EXECUTE FUNCTION public.talkzy_accrue_family_gift_progress();

DROP TRIGGER IF EXISTS talkzy_family_progress_moment_gift ON public.talkzy_moment_gifts;
CREATE TRIGGER talkzy_family_progress_moment_gift
AFTER INSERT ON public.talkzy_moment_gifts
FOR EACH ROW EXECUTE FUNCTION public.talkzy_accrue_family_gift_progress();

REVOKE ALL ON FUNCTION public.talkzy_accrue_family_gift_progress() FROM PUBLIC;
