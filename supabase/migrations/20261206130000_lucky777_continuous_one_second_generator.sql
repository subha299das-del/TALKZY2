-- Lucky 777: continuous server-side one-second result stream, matching Royal 77.
-- Each UTC epoch second receives one immutable 3x3 grid, generated even when nobody spins.
-- The spin RPC keeps its on-demand fallback for a missed cron tick or scheduler delay.

create or replace function public.talkzy_lucky777_generate_second(p_slot_key bigint)
returns void
language plpgsql
set search_path=''
as $$
declare
  v_symbols text[]:=array['SEVEN','BELL','DIAMOND','WATERMELON','GRAPES','MANGO','CHERRY'];
  v_grid text[];
begin
  if p_slot_key is null or p_slot_key<0 then
    raise exception 'INVALID_SLOT_KEY';
  end if;

  select array_agg(
    v_symbols[1+floor(random()*array_length(v_symbols,1))::integer]
    order by n
  )
  into v_grid
  from generate_series(1,9) g(n);

  insert into public.talkzy_lucky777_slots(slot_key,grid,result_ready,created_at)
    values(p_slot_key,v_grid,true,to_timestamp(p_slot_key))
    on conflict(slot_key) do nothing;
end;
$$;

revoke all on function public.talkzy_lucky777_generate_second(bigint) from public,anon,authenticated;
grant execute on function public.talkzy_lucky777_generate_second(bigint) to service_role;

-- Replace any earlier Lucky 777 generator job without touching Royal 77.
do $$
declare v_job record;
begin
  for v_job in
    select jobid from cron.job where jobname='lucky777-global-second-generator'
  loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$$;

select cron.schedule(
  'lucky777-global-second-generator',
  '1 second',
  $$select public.talkzy_lucky777_generate_second(floor(extract(epoch from clock_timestamp()))::bigint);$$
);
