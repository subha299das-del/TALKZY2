-- Precompute and lock every 3 Patti round result before its betting window opens.
-- Hands/winner remain hidden from the state RPC until the reveal phase.
alter table public.talkzy_three_patti_rounds
  add column if not exists result_commitment text,
  add column if not exists result_nonce text;

create or replace function public.talkzy_three_patti_prepare_result()
returns trigger language plpgsql set search_path='' as $$
declare v_hands jsonb; v_winner text; v_nonce text;
begin
  if new.hands is not null or new.winning_seat is not null then
    raise exception 'RESULT_MUST_BE_PREPARED_BY_SERVER_TRIGGER';
  end if;
  with shuffled as (
    select row_number() over(order by extensions.gen_random_bytes(32)) as pos, rank, suit
    from generate_series(2,14) as ranks(rank)
    cross join generate_series(1,4) as suits(suit)
  ), dealt as (
    select case when pos<=3 then 'A' when pos<=6 then 'B' else 'C' end as seat,
      (pos-1)%3 as card_pos,jsonb_build_object('rank',rank,'suit',suit) as card
    from shuffled where pos<=9
  ), hands as (
    select seat,jsonb_agg(card order by card_pos) as hand from dealt group by seat
  ), scored as (
    select seat,hand,public.talkzy_three_patti_hand_score(hand) as score from hands
  )
  select jsonb_object_agg(seat,hand),(array_agg(seat order by score desc,seat))[1]
    into v_hands,v_winner from scored;
  v_nonce:=encode(extensions.gen_random_bytes(32),'hex');
  new.hands:=v_hands;
  new.winning_seat:=v_winner;
  new.result_nonce:=v_nonce;
  new.result_commitment:=encode(extensions.digest(convert_to(
    new.game_day::text||':'||new.daily_round_number::text||':'||v_winner||':'||v_hands::text||':'||v_nonce,
    'UTF8'),'sha256'),'hex');
  return new;
end $$;

drop trigger if exists talkzy_three_patti_prepare_result on public.talkzy_three_patti_rounds;
create trigger talkzy_three_patti_prepare_result
before insert on public.talkzy_three_patti_rounds
for each row execute function public.talkzy_three_patti_prepare_result();

-- Keep the precomputed hands; the reveal transition only changes the phase.
do $$
declare
  v_def text;
  v_old text := $old$    with shuffled as (
      select row_number() over(order by gen_random_uuid()) as pos, rank, suit
      from generate_series(2,14) as ranks(rank)
      cross join generate_series(1,4) as suits(suit)
    ), dealt as (
      select case when pos<=3 then 'A' when pos<=6 then 'B' else 'C' end as seat,
        (pos-1)%3 as card_pos, jsonb_build_object('rank',rank,'suit',suit) as card
      from shuffled where pos<=9
    ), hands as (
      select seat,jsonb_agg(card order by card_pos) as hand from dealt group by seat
    ), scored as (
      select seat,hand,public.talkzy_three_patti_hand_score(hand) as score from hands
    )
    select jsonb_object_agg(seat,hand),(array_agg(seat order by score desc,seat))[1]
      into v_hands,v_winner from scored;
    update public.talkzy_three_patti_rounds set phase='highlight',hands=v_hands,winning_seat=v_winner
      where id=r.id returning * into r;$old$;
  v_new text := $new$    update public.talkzy_three_patti_rounds set phase='highlight'
      where id=r.id returning * into r;$new$;
begin
  select pg_get_functiondef('public.talkzy_three_patti_advance(uuid)'::regprocedure) into v_def;
  if position(v_old in v_def)=0 then raise exception 'Expected reveal block not found'; end if;
  v_def:=replace(v_def,v_old,v_new);
  v_def:=replace(v_def,
    $needle$'hands',r.hands,'winning_seat',r.winning_seat,'payout_multiplier',2.9$needle$,
    $replacement$'hands',case when r.phase in ('highlight','result','completed') then r.hands else null end,
      'winning_seat',case when r.phase in ('highlight','result','completed') then r.winning_seat else null end,
      'result_commitment',r.result_commitment,
      'result_nonce',case when r.phase in ('highlight','result','completed') then r.result_nonce else null end,
      'payout_multiplier',2.9$replacement$);
  execute v_def;
end $$;

revoke all on function public.talkzy_three_patti_prepare_result() from public,anon,authenticated;
