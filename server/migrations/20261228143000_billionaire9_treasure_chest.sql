-- Billionaire 9 Treasure Chest: three chest symbols open a one-time, user-selected bonus.
CREATE TABLE IF NOT EXISTS public.talkzy_billionaire9_chest_bonus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  spin_id uuid NOT NULL UNIQUE REFERENCES public.talkzy_billionaire9_spins(id) ON DELETE CASCADE,
  line_bet bigint NOT NULL CHECK (line_bet BETWEEN 1 AND 100000),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','claimed')),
  selected_multipliers integer[],
  reward bigint NOT NULL DEFAULT 0 CHECK (reward >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz
);
-- Upgrade safely if an earlier draft of this migration was already applied.
ALTER TABLE public.talkzy_billionaire9_chest_bonus ADD COLUMN IF NOT EXISTS id uuid DEFAULT gen_random_uuid();
ALTER TABLE public.talkzy_billionaire9_chest_bonus ALTER COLUMN id SET NOT NULL;
ALTER TABLE public.talkzy_billionaire9_chest_bonus DROP CONSTRAINT IF EXISTS talkzy_billionaire9_chest_bonus_pkey;
ALTER TABLE public.talkzy_billionaire9_chest_bonus ADD CONSTRAINT talkzy_billionaire9_chest_bonus_pkey PRIMARY KEY (id);
ALTER TABLE public.talkzy_billionaire9_chest_bonus ALTER COLUMN user_id SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_billionaire9_chest_one_pending_per_user
  ON public.talkzy_billionaire9_chest_bonus(user_id) WHERE status='pending';
ALTER TABLE public.talkzy_billionaire9_chest_bonus ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.talkzy_billionaire9_create_chest_pending(p_user_id uuid,p_spin_id uuid)
RETURNS jsonb LANGUAGE plpgsql SET search_path TO ''
AS $function$
DECLARE v_spin public.talkzy_billionaire9_spins; v_grid text[]; v_pending public.talkzy_billionaire9_chest_bonus;
BEGIN
  IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED' USING errcode='42501'; END IF;
  SELECT * INTO v_spin FROM public.talkzy_billionaire9_spins WHERE id=p_spin_id AND user_id=p_user_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'SPIN_NOT_FOUND'; END IF;
  SELECT grid INTO v_grid FROM public.talkzy_billionaire9_slots WHERE id=v_spin.slot_id;
  IF (SELECT count(*) FROM unnest(v_grid) s WHERE s='C')<3 THEN
    RETURN jsonb_build_object('triggered',false);
  END IF;
  INSERT INTO public.talkzy_billionaire9_chest_bonus(user_id,spin_id,line_bet)
  VALUES(p_user_id,p_spin_id,v_spin.line_bet)
  ON CONFLICT DO NOTHING;
  SELECT * INTO v_pending FROM public.talkzy_billionaire9_chest_bonus
    WHERE user_id=p_user_id AND status='pending' ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('triggered',false); END IF;
  RETURN jsonb_build_object('triggered',true,'pending',true,'status',v_pending.status,
    'spin_id',v_pending.spin_id,'line_bet',v_pending.line_bet,
    'multipliers',jsonb_build_array(10,20,40,50,60,70));
END $function$;

CREATE OR REPLACE FUNCTION public.talkzy_billionaire9_get_chest_pending(p_user_id uuid)
RETURNS jsonb LANGUAGE plpgsql SET search_path TO ''
AS $function$
DECLARE v public.talkzy_billionaire9_chest_bonus;
BEGIN
  IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED' USING errcode='42501'; END IF;
  SELECT * INTO v FROM public.talkzy_billionaire9_chest_bonus
    WHERE user_id=p_user_id AND status='pending' ORDER BY created_at DESC LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('pending',false); END IF;
  RETURN jsonb_build_object('pending',true,'spin_id',v.spin_id,'line_bet',v.line_bet,
    'multipliers',jsonb_build_array(10,20,40,50,60,70));
END $function$;

CREATE OR REPLACE FUNCTION public.talkzy_billionaire9_claim_chest(p_user_id uuid,p_multipliers integer[])
RETURNS jsonb LANGUAGE plpgsql SET search_path TO ''
AS $function$
DECLARE v public.talkzy_billionaire9_chest_bonus; v_reward bigint; v_balance bigint;
BEGIN
  IF coalesce(auth.jwt()->>'role','')<>'service_role' THEN RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED' USING errcode='42501'; END IF;
  IF p_multipliers IS NULL OR cardinality(p_multipliers)<>3
    OR (SELECT count(DISTINCT x) FROM unnest(p_multipliers) x)<>3
    OR EXISTS(SELECT 1 FROM unnest(p_multipliers) x WHERE x NOT IN (10,20,40,50,60,70)) THEN
    RAISE EXCEPTION 'INVALID_CHEST_SELECTION';
  END IF;
  SELECT * INTO v FROM public.talkzy_billionaire9_chest_bonus
    WHERE user_id=p_user_id AND status='pending' ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PENDING_CHEST'; END IF;
  v_reward:=v.line_bet*(p_multipliers[1]+p_multipliers[2]+p_multipliers[3]);
  UPDATE public.talkzy_wallets SET balance=balance+v_reward,updated_at=now()
    WHERE user_id=p_user_id RETURNING balance INTO v_balance;
  IF NOT FOUND THEN RAISE EXCEPTION 'WALLET_NOT_FOUND'; END IF;
  UPDATE public.talkzy_billionaire9_chest_bonus SET status='claimed',selected_multipliers=p_multipliers,
    reward=v_reward,claimed_at=now() WHERE id=v.id;
  INSERT INTO public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
  VALUES(p_user_id,v_reward,v_balance,'billionaire9_chest',v.spin_id,
    'Billionaire 9 Treasure Chest: selected multipliers '||array_to_string(p_multipliers,','));
  RETURN jsonb_build_object('claimed',true,'duplicate',false,'reward',v_reward,'balance',v_balance,
    'selected_multipliers',to_jsonb(p_multipliers));
END $function$;
