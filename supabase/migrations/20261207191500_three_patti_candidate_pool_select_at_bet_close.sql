-- 3 Patti: prepare a pool of candidate outcomes before betting; select one only when betting closes.
drop trigger if exists talkzy_three_patti_prepare_result on public.talkzy_three_patti_rounds;
drop function if exists public.talkzy_three_patti_prepare_result();

create table if not exists public.talkzy_three_patti_candidates (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_three_patti_rounds(id) on delete cascade,
  candidate_number integer not null,
  hands jsonb not null,
  winning_seat text not null check (winning_seat in ('A','B','C')),
  result_nonce text not null,
  result_commitment text not null,
  created_at timestamptz not null default now(),
  unique(round_id,candidate_number)
);
create index if not exists talkzy_three_patti_candidates_round_idx
  on public.talkzy_three_patti_candidates(round_id,candidate_number);
alter table public.talkzy_three_patti_candidates enable row level security;
revoke all on public.talkzy_three_patti_candidates from public,anon,authenticated;

create or replace function public.talkzy_three_patti_make_candidates()
returns trigger language plpgsql set search_path='' as $$
declare i integer; v_hands jsonb; v_winner text; v_nonce text;
begin
  for i in 1..50 loop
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
    ), scored as (
      select seat,hand,public.talkzy_three_patti_hand_score(hand) as score from hands
    )
    select jsonb_object_agg(seat,hand),(array_agg(seat order by score desc,seat))[1]
      into v_hands,v_winner from scored;
    v_nonce:=encode(extensions.gen_random_bytes(32),'hex');
    insert into public.talkzy_three_patti_candidates(
      round_id,candidate_number,hands,winning_seat,result_nonce,result_commitment
    ) values (
      new.id,i,v_hands,v_winner,v_nonce,
      encode(extensions.digest(convert_to(
        new.game_day::text||':'||new.daily_round_number::text||':'||i::text||':'||
        v_winner||':'||v_hands::text||':'||v_nonce,'UTF8'),'sha256'),'hex')
    );
  end loop;
  return new;
end $$;

drop trigger if exists talkzy_three_patti_make_candidates on public.talkzy_three_patti_rounds;
create trigger talkzy_three_patti_make_candidates
after insert on public.talkzy_three_patti_rounds
for each row execute function public.talkzy_three_patti_make_candidates();

-- Selection is performed once, at the exact betting-close transition (30 seconds).
do $$
declare
  v_def text;
  v_old text := $old$  if v_elapsed>=30 and r.phase='betting' then
    update public.talkzy_three_patti_rounds set phase='revealing' where id=r.id returning * into r;
  end if;$old$;
  v_new text := $new$  if v_elapsed>=30 and r.phase='betting' then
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
  end if;$new$;
begin
  select pg_get_functiondef('public.talkzy_three_patti_advance(uuid)'::regprocedure) into v_def;
  if position(v_old in v_def)=0 then raise exception 'Bet-close transition not found; migration aborted'; end if;
  v_def:=replace(v_def,v_old,v_new);
  execute v_def;
end $$;
