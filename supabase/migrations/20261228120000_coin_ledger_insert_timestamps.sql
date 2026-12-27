-- Use wall-clock insertion time for each wallet ledger row.
-- now() is fixed at transaction start, so concurrent wallet operations can
-- appear out of order and debit/payout rows in one transaction tie exactly.
-- clock_timestamp() is evaluated for each inserted row and preserves the
-- actual insert sequence for future wallet history reconciliation.
ALTER TABLE public.talkzy_coin_ledger
  ALTER COLUMN created_at SET DEFAULT clock_timestamp();
