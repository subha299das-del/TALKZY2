-- TALKZY wallet history schema for the existing Neon-backed TALKZY database.
-- The mobile API enforces user ownership; this PostgreSQL deployment does not define
-- Supabase's anon/authenticated database roles, so access is enforced by the API layer.

CREATE TABLE IF NOT EXISTS public.talkzy_diamond_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  amount bigint NOT NULL,
  balance_after bigint NOT NULL,
  event_type text NOT NULL DEFAULT 'diamond_balance_change',
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS talkzy_diamond_ledger_user_created_idx
  ON public.talkzy_diamond_ledger(user_id, created_at DESC, id DESC);

CREATE OR REPLACE FUNCTION public.talkzy_record_diamond_wallet_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $fn$
DECLARE v_delta bigint;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_delta := COALESCE(NEW.balance, 0);
    IF v_delta <> 0 THEN
      INSERT INTO public.talkzy_diamond_ledger(user_id, amount, balance_after, event_type, note)
      VALUES (NEW.user_id, v_delta, NEW.balance, 'diamond_wallet_created', 'Initial diamond balance');
    END IF;
    RETURN NEW;
  END IF;
  v_delta := COALESCE(NEW.balance, 0) - COALESCE(OLD.balance, 0);
  IF v_delta <> 0 THEN
    INSERT INTO public.talkzy_diamond_ledger(user_id, amount, balance_after, event_type, note)
    VALUES (NEW.user_id, v_delta, NEW.balance, 'diamond_balance_change', 'Diamond balance changed');
  END IF;
  RETURN NEW;
END
$fn$;

DROP TRIGGER IF EXISTS talkzy_diamond_wallet_history ON public.talkzy_diamond_wallets;
CREATE TRIGGER talkzy_diamond_wallet_history
AFTER INSERT OR UPDATE OF balance ON public.talkzy_diamond_wallets
FOR EACH ROW EXECUTE FUNCTION public.talkzy_record_diamond_wallet_change();

CREATE TABLE IF NOT EXISTS public.talkzy_recharge_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coins bigint NOT NULL CHECK (coins > 0),
  amount_paid numeric(14,2) NOT NULL CHECK (amount_paid >= 0),
  currency text NOT NULL DEFAULT 'INR',
  payment_provider text,
  provider_order_id text,
  provider_payment_id text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS talkzy_recharge_history_user_created_idx
  ON public.talkzy_recharge_history(user_id, created_at DESC, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_recharge_history_provider_payment_uidx
  ON public.talkzy_recharge_history(payment_provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;
