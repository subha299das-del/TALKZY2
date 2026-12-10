-- Align the room gift transaction constraint with the live gift price.
-- Existing historical rows may use the previous 20-coin unit price, so keep
-- this constraint NOT VALID while enforcing 60000 for all new/updated rows.
alter table public.talkzy_room_gift_transactions
  drop constraint if exists talkzy_room_gift_transactions_unit_price_check;

alter table public.talkzy_room_gift_transactions
  add constraint talkzy_room_gift_transactions_unit_price_check
  check (unit_price = 60000) not valid;
