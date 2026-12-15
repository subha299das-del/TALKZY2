-- Coin Seller manual Gold Coin transfers and receiver system notifications.
-- Seller designation is controlled by the authenticated Founder/owner API.
CREATE TABLE IF NOT EXISTS public.talkzy_coin_sellers (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.talkzy_recharge_history
  ADD COLUMN IF NOT EXISTS seller_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS seller_talkzy_id text;

CREATE TABLE IF NOT EXISTS public.talkzy_coin_seller_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL UNIQUE,
  seller_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  recipient_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  coins bigint NOT NULL CHECK (coins > 0),
  seller_balance_after bigint NOT NULL,
  recipient_balance_after bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (seller_user_id <> recipient_user_id)
);
CREATE INDEX IF NOT EXISTS talkzy_coin_seller_transfers_seller_created_idx
  ON public.talkzy_coin_seller_transfers(seller_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS talkzy_coin_seller_transfers_recipient_created_idx
  ON public.talkzy_coin_seller_transfers(recipient_user_id, created_at DESC);

REVOKE ALL ON public.talkzy_coin_sellers FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.talkzy_coin_seller_transfers FROM PUBLIC, anon, authenticated;
