-- Attribute delayed/offline payouts to the round's scheduled result time,
-- not to the later moment when a sleeping backend is next contacted.
create or replace function public.talkzy_royal_fruit_stamp_payout_time()
returns trigger
language plpgsql
set search_path=''
as $$
declare
  v_result_at timestamptz;
begin
  if new.event_type = 'fruit_crown_win' and new.reference_id is not null then
    select r.started_at + interval '47 seconds'
    into v_result_at
    from public.talkzy_royal_fruit_rounds r
    where r.id = new.reference_id;

    if v_result_at is not null then
      new.created_at := v_result_at;
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.talkzy_royal_fruit_stamp_payout_time() from public, anon, authenticated;
grant execute on function public.talkzy_royal_fruit_stamp_payout_time() to service_role;

drop trigger if exists talkzy_royal_fruit_stamp_payout_time on public.talkzy_coin_ledger;
create trigger talkzy_royal_fruit_stamp_payout_time
before insert on public.talkzy_coin_ledger
for each row
when (new.event_type = 'fruit_crown_win')
execute function public.talkzy_royal_fruit_stamp_payout_time();