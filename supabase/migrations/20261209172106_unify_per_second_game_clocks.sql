-- Keep all global game clocks at one-second precision without launching eleven
-- independent PostgreSQL cron sessions concurrently. The dispatcher isolates each
-- game's failure so one broken game cannot stop the other clocks.
create or replace function public.talkzy_game_clock_dispatcher()
returns jsonb language plpgsql set search_path='' as $$
declare
  v_slot bigint := floor(extract(epoch from clock_timestamp()))::bigint;
  v_results jsonb := '{}'::jsonb;
begin
  begin perform public.talkzy_royal77_generate_second(v_slot); v_results:=v_results||'{"royal77":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"royal77":"error"}'::jsonb; raise log 'TALKZY royal77 clock: %',sqlerrm; end;
  begin perform public.talkzy_divine_jackpot_generate_second(v_slot); v_results:=v_results||'{"divine_jackpot":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"divine_jackpot":"error"}'::jsonb; raise log 'TALKZY divine clock: %',sqlerrm; end;
  begin perform public.talkzy_royal_fruit_cron_tick(); v_results:=v_results||'{"royal_fruit":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"royal_fruit":"error"}'::jsonb; raise log 'TALKZY fruit clock: %',sqlerrm; end;
  begin perform public.talkzy_lucky_elephant_cron_tick(); v_results:=v_results||'{"lucky_elephant":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"lucky_elephant":"error"}'::jsonb; raise log 'TALKZY elephant clock: %',sqlerrm; end;
  begin perform public.talkzy_jungle_kingdom_cron_tick(); v_results:=v_results||'{"jungle_kingdom":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"jungle_kingdom":"error"}'::jsonb; raise log 'TALKZY kingdom clock: %',sqlerrm; end;
  begin perform public.talkzy_ruby_jackpot_cron_tick(); v_results:=v_results||'{"ruby_jackpot":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"ruby_jackpot":"error"}'::jsonb; raise log 'TALKZY ruby clock: %',sqlerrm; end;
  begin perform public.talkzy_billionaire9_generate_second(v_slot); v_results:=v_results||'{"billionaire9":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"billionaire9":"error"}'::jsonb; raise log 'TALKZY billionaire clock: %',sqlerrm; end;
  begin perform public.talkzy_lucky777_generate_second(v_slot); v_results:=v_results||'{"lucky777":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"lucky777":"error"}'::jsonb; raise log 'TALKZY lucky777 clock: %',sqlerrm; end;
  begin perform public.talkzy_automatic_greedy_provisional_tick(); v_results:=v_results||'{"greedy_provisional":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"greedy_provisional":"error"}'::jsonb; raise log 'TALKZY greedy provisional clock: %',sqlerrm; end;
  begin perform public.talkzy_crash_rocket_provisional_tick(); v_results:=v_results||'{"crash_provisional":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"crash_provisional":"error"}'::jsonb; raise log 'TALKZY crash provisional clock: %',sqlerrm; end;
  begin perform public.talkzy_crash_rocket_autonomous_tick(); v_results:=v_results||'{"crash_autonomous":"ok"}'::jsonb;
  exception when others then v_results:=v_results||'{"crash_autonomous":"error"}'::jsonb; raise log 'TALKZY crash autonomous clock: %',sqlerrm; end;
  return jsonb_build_object('slot_key',v_slot,'games',v_results);
end; $$;

revoke all on function public.talkzy_game_clock_dispatcher() from public,anon,authenticated,service_role;
grant execute on function public.talkzy_game_clock_dispatcher() to postgres;

do $$
declare j record;
begin
 for j in select jobid from cron.job where jobname in (
  'royal77-global-second-generator','divine-jackpot-global-second-generator',
  'royal-fruit-crown-global-round-clock','lucky-elephant-global-round-clock',
  'jungle-kingdom-global-round-clock','ruby-jackpot-global-round-clock',
  'billionaire9-global-second-generator','lucky777-global-second-generator',
  'automatic-greedy-provisional-results','crash-rocket-provisional-result-tick',
  'crash-rocket-autonomous-round-driver'
 ) loop perform cron.unschedule(j.jobid); end loop;
 perform cron.schedule('talkzy-unified-game-clock','1 second',
  'select public.talkzy_game_clock_dispatcher();');
end $$;
