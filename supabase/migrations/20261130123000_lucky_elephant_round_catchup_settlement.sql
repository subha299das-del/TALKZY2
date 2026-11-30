create or replace function public.talkzy_lucky_elephant_advance_round()
returns jsonb language plpgsql set search_path='' as $$
declare
 v_epoch timestamptz; v_now timestamptz:=clock_timestamp(); v_current_no bigint; v_last_no bigint;
 v_start timestamptz; v_elapsed numeric; v_phase text; v_winner text; v_old_phase text;
 r public.talkzy_lucky_elephant_rounds; w record; v_balance bigint;
begin
 if coalesce(auth.jwt()->>'role','') <> 'service_role' then raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_lucky_elephant_global_round'));
 select epoch_at into v_epoch from public.talkzy_lucky_elephant_clock where singleton=true for update;
 if v_epoch is null then raise exception 'LUCKY_ELEPHANT_CLOCK_NOT_INITIALIZED'; end if;
 v_current_no:=greatest(1,floor(extract(epoch from (v_now-v_epoch))/52)::bigint+1);
 select coalesce(max(round_number),0) into v_last_no from public.talkzy_lucky_elephant_rounds;
 for r in select * from public.talkzy_lucky_elephant_rounds where phase <> 'completed' order by round_number for update loop
   v_start:=v_epoch+((r.round_number-1)*interval '52 seconds');
   v_elapsed:=extract(epoch from (v_now-v_start));
   if v_elapsed<0 then continue; end if;
   v_old_phase:=r.phase; v_winner:=r.winning_food;
   if v_elapsed>=47 and v_winner is null then
     v_winner:=(array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int];
   end if;
   v_phase:=case when v_elapsed>=52 then 'completed' when v_elapsed>=47 then 'result' when v_elapsed>=37 then 'drawing' else 'betting' end;
   if r.phase is distinct from v_phase or r.winning_food is distinct from v_winner then
     update public.talkzy_lucky_elephant_rounds set phase=v_phase,winning_food=v_winner,
       bet_closes_at=v_start+interval '37 seconds',
       animation_ends_at=case when v_elapsed>=37 then v_start+interval '47 seconds' else null end,
       result_ends_at=case when v_elapsed>=47 then v_start+interval '52 seconds' else null end where id=r.id;
   end if;
   if v_winner is not null and v_old_phase not in ('result','completed') then
     for w in select user_id,sum(amount * case food when 'Chicken' then 45 when 'Apple' then 5 when 'Lemon' then 5
       when 'Strawberry' then 5 when 'Mango' then 5 when 'Fish' then 10 when 'Burger' then 15 when 'Pizza' then 25 end)::bigint payout
       from public.talkzy_lucky_elephant_bets where round_id=r.id and food=v_winner group by user_id loop
       if w.payout>0 then
         insert into public.talkzy_wallets(user_id,balance) values(w.user_id,0) on conflict(user_id) do nothing;
         update public.talkzy_wallets set balance=balance+w.payout,updated_at=v_now where user_id=w.user_id returning balance into v_balance;
         insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
           values(w.user_id,w.payout,v_balance,'lucky_elephant_win',r.id,'Lucky Elephant winning payout');
       end if;
     end loop;
   end if;
 end loop;
 if v_current_no>v_last_no then
   perform pg_catalog.setval(pg_catalog.pg_get_serial_sequence('public.talkzy_lucky_elephant_rounds','round_number'),greatest(v_last_no,1),v_last_no>0);
   insert into public.talkzy_lucky_elephant_rounds(round_number,phase,started_at,bet_closes_at,animation_ends_at,result_ends_at,winning_food)
   select g.round_no,
     case when g.elapsed>=52 then 'completed' when g.elapsed>=47 then 'result' when g.elapsed>=37 then 'drawing' else 'betting' end,
     g.round_start,g.round_start+interval '37 seconds',
     case when g.elapsed>=37 then g.round_start+interval '47 seconds' else null end,
     case when g.elapsed>=47 then g.round_start+interval '52 seconds' else null end,
     case when g.elapsed>=47 then (array['Chicken','Apple','Lemon','Strawberry','Mango','Fish','Burger','Pizza'])[1+floor(random()*8)::int] else null end
   from (select n as round_no,v_epoch+((n-1)*interval '52 seconds') as round_start,
     extract(epoch from (v_now-(v_epoch+((n-1)*interval '52 seconds')))) as elapsed
     from pg_catalog.generate_series(v_last_no+1,v_current_no) as n) g;
 end if;
 select * into r from public.talkzy_lucky_elephant_rounds where phase in ('betting','drawing','result') order by round_number desc limit 1;
 if r.id is null then raise exception 'LUCKY_ELEPHANT_ACTIVE_ROUND_MISSING'; end if;
 return jsonb_build_object('id',r.id,'number',r.round_number,'phase',r.phase,'started_at',r.started_at,
   'bet_closes_at',r.bet_closes_at,'animation_ends_at',r.animation_ends_at,'result_ends_at',r.result_ends_at,'winning_food',r.winning_food);
end $$;
revoke all on function public.talkzy_lucky_elephant_advance_round() from public,anon,authenticated;
grant execute on function public.talkzy_lucky_elephant_advance_round() to service_role;