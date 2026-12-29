-- Lucky 777: correct winning-cell coordinates, enforce the per-user 20k history cap,
-- and prune unreferenced one-second result slots without breaking spin history.

create index if not exists talkzy_lucky777_spins_slot_idx
  on public.talkzy_lucky777_spins(slot_id);

create or replace function public.talkzy_lucky777_cells_from_lines(p_lines jsonb)
returns jsonb
language plpgsql
immutable
set search_path=''
as $$
declare
  v_line jsonb;
  v_cells integer[];
  v_cell integer;
  v_result jsonb := '[]'::jsonb;
begin
  for v_line in select value from jsonb_array_elements(coalesce(p_lines,'[]'::jsonb)) loop
    v_cells := case v_line->>'line'
      when 'top' then array[1,2,3]
      when 'middle' then array[4,5,6]
      when 'bottom' then array[7,8,9]
      when 'diagonal_down' then array[1,5,9]
      when 'diagonal_up' then array[7,5,3]
      else null
    end;
    if v_cells is not null then
      foreach v_cell in array v_cells loop
        v_result := v_result || jsonb_build_array(
          jsonb_build_array(((v_cell-1)/3), mod(v_cell-1,3))
        );
      end loop;
    end if;
  end loop;
  return v_result;
end;
$$;

revoke all on function public.talkzy_lucky777_cells_from_lines(jsonb) from public,anon,authenticated;
grant execute on function public.talkzy_lucky777_cells_from_lines(jsonb) to service_role;

create or replace function public.talkzy_lucky777_fix_spin_cells()
returns trigger
language plpgsql
set search_path=''
as $$
begin
  new.winning_cells := public.talkzy_lucky777_cells_from_lines(new.winning_lines);
  return new;
end;
$$;

drop trigger if exists talkzy_lucky777_fix_cells_before_insert on public.talkzy_lucky777_spins;
create trigger talkzy_lucky777_fix_cells_before_insert
before insert or update of winning_lines on public.talkzy_lucky777_spins
for each row execute function public.talkzy_lucky777_fix_spin_cells();

-- Repair any historical rows as well; the migration does not delete spin records.
update public.talkzy_lucky777_spins
set winning_cells = public.talkzy_lucky777_cells_from_lines(winning_lines)
where winning_cells is distinct from public.talkzy_lucky777_cells_from_lines(winning_lines);

create or replace function public.talkzy_lucky777_enforce_history_cap()
returns trigger
language plpgsql
set search_path=''
as $$
begin
  delete from public.talkzy_lucky777_spins old_spin
  where old_spin.id in (
    select id
    from public.talkzy_lucky777_spins
    where user_id = new.user_id
    order by created_at desc, spin_number desc
    offset 20000
  );
  return null;
end;
$$;

drop trigger if exists talkzy_lucky777_history_cap_after_insert on public.talkzy_lucky777_spins;
create trigger talkzy_lucky777_history_cap_after_insert
after insert on public.talkzy_lucky777_spins
for each row execute function public.talkzy_lucky777_enforce_history_cap();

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
