-- Royal 77: run the global result generator from Supabase Cron every second.
-- The function remains SECURITY INVOKER and executable only by service_role and its owner.

create or replace function public.talkzy_royal77_generate_second(p_slot_key bigint)
returns void
language plpgsql
set search_path=''
as $$
declare
  v_symbols text[]:=array['777','77','7','BAR3','BAR2','BAR1','CHERRY'];
  v_reels text[];
  v_multiplier integer;
begin
  if p_slot_key is null or p_slot_key<0 then raise exception 'INVALID_SLOT_KEY'; end if;

  select array_agg(v_symbols[1+floor(random()*array_length(v_symbols,1))::integer] order by n)
    into v_reels from generate_series(1,3) g(n);
  v_multiplier:=(array[2,3,5,10])[1+floor(random()*4)::integer];

  insert into public.talkzy_royal77_slots(slot_key,reels,multiplier,result_ready,created_at)
    values(p_slot_key,v_reels,v_multiplier,true,to_timestamp(p_slot_key))
    on conflict(slot_key) do nothing;
end;
$$;

revoke all on function public.talkzy_royal77_generate_second(bigint) from public,anon,authenticated;
grant execute on function public.talkzy_royal77_generate_second(bigint) to service_role;

do $$
declare v_job record;
begin
  for v_job in select jobid from cron.job where jobname='royal77-global-second-generator' loop
    perform cron.unschedule(v_job.jobid);
  end loop;
end;
$$;

select cron.schedule(
  'royal77-global-second-generator',
  '1 second',
  $$select public.talkzy_royal77_generate_second(floor(extract(epoch from clock_timestamp()))::bigint);$$
);
