-- Lucky 777 orphan-slot cleanup.
-- Removes only result slots older than ten minutes that are not referenced by any spin.
create or replace function public.talkzy_lucky777_prune_orphan_slots()
returns bigint
language plpgsql
set search_path=''
as $$
declare
  v_deleted bigint;
begin
  delete from public.talkzy_lucky777_slots slot
  where slot.created_at < clock_timestamp() - interval '10 minutes'
    and not exists (
      select 1 from public.talkzy_lucky777_spins spin
      where spin.slot_id = slot.id
    );
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.talkzy_lucky777_prune_orphan_slots() from public,anon,authenticated,service_role;
grant execute on function public.talkzy_lucky777_prune_orphan_slots() to postgres;

do $$
declare
  v_job record;
begin
  for v_job in select jobid from cron.job where jobname='talkzy-lucky777-slot-cleanup' loop
    perform cron.unschedule(v_job.jobid);
  end loop;
  perform cron.schedule(
    'talkzy-lucky777-slot-cleanup',
    '10 minutes',
    'select public.talkzy_lucky777_prune_orphan_slots();'
  );
end;
$$;

-- First cleanup is safe: only unreferenced slots older than ten minutes are removed.
select public.talkzy_lucky777_prune_orphan_slots();
