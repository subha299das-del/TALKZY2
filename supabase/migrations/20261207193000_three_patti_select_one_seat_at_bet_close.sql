-- Replace the rejected candidate-pool model with one selected winning seat per round.
drop trigger if exists talkzy_three_patti_make_candidates on public.talkzy_three_patti_rounds;
drop function if exists public.talkzy_three_patti_make_candidates();
drop table if exists public.talkzy_three_patti_candidates;

create table if not exists public.talkzy_three_patti_selection_config (
  id boolean primary key default true check (id),
  selection_mode text not null default 'random' check (selection_mode in ('random','fixed_seat')),
  fixed_seat text check (fixed_seat in ('A','B','C')),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
alter table public.talkzy_three_patti_selection_config enable row level security;
revoke all on public.talkzy_three_patti_selection_config from public,anon,authenticated;
insert into public.talkzy_three_patti_selection_config(id,selection_mode)
values(true,'random') on conflict(id) do nothing;

do $$
declare
  v_def text;
  v_old text := $old$  if v_elapsed>=30 and r.phase='betting' then
    select c.hands,c.winning_seat,c.result_nonce,c.result_commitment
      into v_hands,v_winner,r.result_nonce,r.result_commitment
    from public.talkzy_three_patti_candidates c
    where c.round_id=r.id
    order by gen_random_uuid()
    limit 1;
    if v_hands is null or v_winner is null then
      raise exception 'THREE_PATTI_CANDIDATE_POOL_MISSING';
    end if;
    update public.talkzy_three_patti_rounds
      set phase='revealing',hands=v_hands,winning_seat=v_winner,
          result_nonce=r.result_nonce,result_commitment=r.result_commitment
      where id=r.id returning * into r;
  end if;$old$;
  v_new text := $new$  if v_elapsed>=30 and r.phase='betting' then
    select case when selection_mode='fixed_seat' then fixed_seat
                else (array['A','B','C'])[1+floor(random()*3)::integer] end
      into v_winner from public.talkzy_three_patti_selection_config where id=true;
    if v_winner is null then
      v_winner := (array['A','B','C'])[1+floor(random()*3)::integer];
    end if;
    for attempt in 1..2000 loop
      with shuffled as (
        select row_number() over(order by gen_random_uuid()) as pos, rank, suit
        from generate_series(2,14) as ranks(rank)
        cross join generate_series(1,4) as suits(suit)
      ), dealt as (
        select case when pos<=3 then 'A' when pos<=6 then 'B' else 'C' end as seat,
          (pos-1)%3 as card_pos,jsonb_build_object('rank',rank,'suit',suit) as card
        from shuffled where pos<=9
      ), hands as (
        select seat,jsonb_agg(card order by card_pos) as hand from dealt group by seat
      )
      select jsonb_object_agg(seat,hand) into v_hands from hands;
      if (select count(*) from (
        select seat,public.talkzy_three_patti_hand_score(hand) as score
        from jsonb_each(v_hands) e(seat,hand)
      ) s where s.score > public.talkzy_three_patti_hand_score(v_hands->v_winner))=0
      and (select count(*) from (
        select seat,public.talkzy_three_patti_hand_score(hand) as score
        from jsonb_each(v_hands) e(seat,hand)
      ) s where s.score = public.talkzy_three_patti_hand_score(v_hinner))=1 then
        exit;
      end if;
      v_hands := null;
    end loop;
    if v_hands is null then raise exception 'UNIQUE_WINNING_HAND_COULD_NOT_BE_DEALT'; end if;
    r.result_nonce := encode(extensions.gen_random_bytes(32),'hex');
    r.result_commitment := encode(extensions.digest(convert_to(
      r.game_day::text||':'||r.daily_round_number::text||':'||v_winner||':'||
      v_hands::text||':'||r.result_nonce,'UTF8'),'sha256'),'hex');
    update public.talkzy_three_patti_rounds
      set phase='revealing',hands=v_hands,winning_seat=v_winner,
          result_nonce=r.result_nonce,result_commitment=r.result_commitment
      where id=r.id returning * into r;
  end if;$new$;
begin
  select pg_get_functiondef('public.talkzy_three_patti_advance(uuid)'::regprocedure) into v_def;
  if position(v_old in v_def)=0 then raise exception 'Candidate selection transition not found'; end if;
  v_def:=replace(v_def,v_old,v_new);
  v_def:=replace(v_def,'  v_balance bigint;','  v_balance bigint;'||chr(10)||'  attempt integer;');
  execute v_def;
end $$;