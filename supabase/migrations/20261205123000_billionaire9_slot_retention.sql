-- Billionaire 9: retain every result referenced by a player's spin while pruning unused clock slots.
-- The generator creates one row per second. Unclaimed rows older than five minutes are safe to remove;
-- rows used by history are protected by the NOT EXISTS check and remain available indefinitely.
create or replace function public.talkzy_billionaire9_prune_unused_slots()
returns bigint
language plpgsql
security definer
set search_path=''
as $$
declare
  v_deleted bigint;
begin
  delete from public.talkzy_billionaire9_slots slot
  where slot.created_at < now() - interval '5 minutes'
    and not exists (
      select 1
      from public.talkzy_billionaire9_spins spin
      where spin.slot_id = slot.id
    );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.talkzy_billionaire9_prune_unused_slots() from public, anon, authenticated;
grant execute on function public.talkzy_billionaire9_prune_unused_slots() to service_role;

do $$
declare
  v_job record;
begin
  for v_job in
    select jobid from cron.job
    where jobname = 'billionaire9-prune-unused-slots'
  loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$$;

select cron.schedule(
  'billionaire9-prune-unused-slots',
  '*/10 * * * *',
  $$select public.talkzy_billionaire9_prune_unused_slots();$$
);
