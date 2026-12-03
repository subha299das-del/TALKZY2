-- Royal 77: keep the global one-result-per-second stream populated by the backend.
-- The spin RPC uses the same epoch-second key, so every user spinning in that second
-- receives the exact same immutable result. Missed ticks during service restarts are
-- safely created on demand by talkzy_royal77_spin.

create or replace function public.talkzy_royal77_generate_second(p_slot_key bigint)
returns void
language plpgsql
security definer
set search_path=''
as $$
declare
  v_symbols text[]:=array['777','77','7','BAR3','BAR2','BAR1','CHERRY'];
  v_reels text[];
  v_multiplier integer;
begin
  if coalesce(auth.jwt()->>'role','')<>'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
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
