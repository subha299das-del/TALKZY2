-- Billionaire 9: pre-generate one immutable 3x3 result for every UTC second,
-- using the same Supabase Cron clock model as Royal 77.
create or replace function public.talkzy_billionaire9_generate_second(p_slot_key bigint)
returns void
language plpgsql
set search_path=''
as $$
declare
  v_grid text[];
begin
  if p_slot_key is null or p_slot_key<0 then raise exception 'INVALID_SLOT_KEY'; end if;

  select array_agg(
    case when sample.r<0.17 then 'J'
         when sample.r<0.32 then 'Q'
         when sample.r<0.46 then 'K'
         when sample.r<0.58 then 'A'
         when sample.r<0.70 then 'E'
         when sample.r<0.81 then 'T'
         when sample.r<0.88 then 'W'
         when sample.r<0.93 then 'C'
         when sample.r<0.98 then 'F'
         else 'P' end
    order by g.n
  ) into v_grid
  from generate_series(1,9) g(n)
  cross join lateral (select random() as r where g.n is not null) sample;

  insert into public.talkzy_billionaire9_slots(slot_key,grid,result_ready,created_at)
    values(p_slot_key,v_grid,true,to_timestamp(p_slot_key))
    on conflict(slot_key) do nothing;
end;
$$;

revoke all on function public.talkzy_billionaire9_generate_second(bigint) from public,anon,authenticated;
grant execute on function public.talkzy_billionaire9_generate_second(bigint) to service_role;

do $$
declare v_job record;
begin
  for v_job in select jobid from cron.job where jobname='billionaire9-global-second-generator' loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$$;

select cron.schedule(
  'billionaire9-global-second-generator',
  '1 second',
  $$select public.talkzy_billionaire9_generate_second(floor(extract(epoch from clock_timestamp()))::bigint);$$
);
