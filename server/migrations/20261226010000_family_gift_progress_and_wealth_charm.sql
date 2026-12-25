-- Family progress and individual Wealth/Charm awards for Gold gifts sent anywhere in TALKZY.
-- This is the Neon migration used by the Render API; no Supabase runtime is required.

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

ALTER TABLE public.talkzy_user_experience
  ADD COLUMN IF NOT EXISTS wealth_coin_remainder SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS charm_coin_remainder SMALLINT NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.talkzy_experience_coin_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('wealth','charm')),
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  coin_amount BIGINT NOT NULL CHECK (coin_amount > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, category, source_type, source_id)
);

CREATE OR REPLACE FUNCTION public.talkzy_award_experience_from_coins(
  p_user_id UUID, p_category TEXT, p_coin_amount BIGINT,
  p_source_type TEXT, p_source_id TEXT
) RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_rate BIGINT;
  v_remainder BIGINT;
  v_total BIGINT;
  v_award BIGINT;
BEGIN
  IF p_user_id IS NULL OR p_coin_amount IS NULL OR p_coin_amount <= 0
     OR p_category NOT IN ('wealth','charm')
     OR COALESCE(p_source_type,'') = '' OR COALESCE(p_source_id,'') = '' THEN
    RAISE EXCEPTION 'INVALID_EXPERIENCE_AWARD';
  END IF;

  INSERT INTO public.talkzy_experience_coin_events(user_id,category,source_type,source_id,coin_amount)
  VALUES(p_user_id,p_category,p_source_type,p_source_id,p_coin_amount)
  ON CONFLICT(user_id,category,source_type,source_id) DO NOTHING;
  IF NOT FOUND THEN RETURN 0; END IF;

  v_rate := CASE WHEN p_category='wealth' THEN 10 ELSE 30 END;
  INSERT INTO public.talkzy_user_experience(user_id)
  VALUES(p_user_id) ON CONFLICT(user_id) DO NOTHING;

  SELECT CASE WHEN p_category='wealth' THEN wealth_coin_remainder ELSE charm_coin_remainder END
    INTO v_remainder
    FROM public.talkzy_user_experience
   WHERE user_id=p_user_id FOR UPDATE;

  v_total := COALESCE(v_remainder,0) + p_coin_amount;
  v_award := v_total / v_rate;

  IF p_category='wealth' THEN
    UPDATE public.talkzy_user_experience
       SET wealth_coin_remainder=MOD(v_total,v_rate)::SMALLINT,
           wealth_exp=wealth_exp+v_award, updated_at=now()
     WHERE user_id=p_user_id;
  ELSE
    UPDATE public.talkzy_user_experience
       SET charm_coin_remainder=MOD(v_total,v_rate)::SMALLINT,
           charm_exp=charm_exp+v_award, updated_at=now()
     WHERE user_id=p_user_id;
  END IF;

  IF v_award>0 THEN
    INSERT INTO public.talkzy_experience_ledger(user_id,category,amount,source_type,source_id)
    VALUES(p_user_id,p_category,v_award,p_source_type,p_source_id)
    ON CONFLICT(category,source_type,source_id,user_id) DO NOTHING;
  END IF;
  RETURN v_award;
END;
$$;

CREATE OR REPLACE FUNCTION public.talkzy_process_family_and_individual_gift()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_family_id BIGINT;
BEGIN
  -- Individual progression applies to gifts sent anywhere in TALKZY.
  PERFORM public.talkzy_award_experience_from_coins(
    NEW.sender_id,'wealth',NEW.total_coins,TG_TABLE_NAME,NEW.id::TEXT
  );
  IF NEW.recipient_id IS NOT NULL THEN
    PERFORM public.talkzy_award_experience_from_coins(
      NEW.recipient_id,'charm',NEW.total_coins,TG_TABLE_NAME,NEW.id::TEXT
    );
  END IF;

  -- Shared family points accrue only when the sender is an active family
  -- Owner, Admin, or Member. The room/moment location is intentionally irrelevant.
  SELECT family_id INTO v_family_id
    FROM public.talkzy_family_members
   WHERE user_id=NEW.sender_id AND role IN ('owner','admin','member')
   LIMIT 1;

  IF v_family_id IS NOT NULL THEN
    INSERT INTO public.talkzy_family_gift_events
      (family_id,sender_id,source_type,source_id,total_coins)
    VALUES(v_family_id,NEW.sender_id,TG_TABLE_NAME,NEW.id,NEW.total_coins)
    ON CONFLICT(source_type,source_id) DO NOTHING;

    IF FOUND THEN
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

DROP TRIGGER IF EXISTS talkzy_family_and_experience_room_gift ON public.talkzy_room_gift_transactions;
CREATE TRIGGER talkzy_family_and_experience_room_gift
AFTER INSERT ON public.talkzy_room_gift_transactions
FOR EACH ROW EXECUTE FUNCTION public.talkzy_process_family_and_individual_gift();

DROP TRIGGER IF EXISTS talkzy_family_and_experience_moment_gift ON public.talkzy_moment_gifts;
CREATE TRIGGER talkzy_family_and_experience_moment_gift
AFTER INSERT ON public.talkzy_moment_gifts
FOR EACH ROW EXECUTE FUNCTION public.talkzy_process_family_and_individual_gift();

REVOKE ALL ON FUNCTION public.talkzy_award_experience_from_coins(UUID,TEXT,BIGINT,TEXT,TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.talkzy_process_family_and_individual_gift() FROM PUBLIC;
