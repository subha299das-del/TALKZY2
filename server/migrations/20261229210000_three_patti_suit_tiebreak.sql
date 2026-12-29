CREATE OR REPLACE FUNCTION public.talkzy_three_patti_hand_score(p_hand jsonb)
 RETURNS numeric[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v_ranks integer[];
  v_suits integer[];
  v_suit_order integer[];
  v_distinct integer;
  v_flush boolean;
  v_straight boolean;
  v_high integer;
  v_pair integer;
  v_kicker integer;
begin
  select array_agg(rank order by rank desc,suit_order desc),
         array_agg(suit order by rank desc,suit_order desc),
         array_agg(suit_order order by rank desc,suit_order desc)
    into v_ranks,v_suits,v_suit_order
  from (
    select (card->>'rank')::integer as rank,
           (card->>'suit')::integer as suit,
           case (card->>'suit')::integer
             when 1 then 4 -- spade
             when 2 then 3 -- heart
             when 4 then 2 -- club
             when 3 then 1 -- diamond
             else 0
           end as suit_order
    from jsonb_array_elements(p_hand) card
  ) cards;
  if coalesce(array_length(v_ranks,1),0)<>3 then raise exception 'INVALID_HAND'; end if;
  select count(distinct x) into v_distinct from unnest(v_ranks) x;
  v_flush := v_suits[1]=v_suits[2] and v_suits[2]=v_suits[3];
  v_straight := v_distinct=3 and (v_ranks[1]-v_ranks[3]=2 or v_ranks=ARRAY[14,3,2]);
  v_high := case when v_ranks=ARRAY[14,13,12] then 15 when v_ranks=ARRAY[14,3,2] then 14 else v_ranks[1] end;
  if v_distinct=1 then return ARRAY[6,v_ranks[1],v_suit_order[1],v_suit_order[2],v_suit_order[3]]::numeric[]; end if;
  if v_straight and v_flush then return ARRAY[5,v_high,v_suit_order[1],v_suit_order[2],v_suit_order[3]]::numeric[]; end if;
  if v_straight then return ARRAY[4,v_high,v_suit_order[1],v_suit_order[2],v_suit_order[3]]::numeric[]; end if;
  if v_flush then return ARRAY[3,v_ranks[1],v_ranks[2],v_ranks[3],v_suit_order[1],v_suit_order[2],v_suit_order[3]]::numeric[]; end if;
  if v_ranks[1]=v_ranks[2] then v_pair:=v_ranks[1];v_kicker:=v_ranks[3];
  elsif v_ranks[2]=v_ranks[3] then v_pair:=v_ranks[2];v_kicker:=v_ranks[1];
  else v_pair:=null; end if;
  if v_pair is not null then return ARRAY[2,v_pair,v_kicker,v_suit_order[1],v_suit_order[2],v_suit_order[3]]::numeric[]; end if;
  return ARRAY[1,v_ranks[1],v_ranks[2],v_ranks[3],v_suit_order[1],v_suit_order[2],v_suit_order[3]]::numeric[];
end
$function$;

DO $verify$
DECLARE
  v_spade numeric[];
  v_heart numeric[];
  v_club_trail numeric[];
  v_diamond_trail numeric[];
BEGIN
  v_spade := public.talkzy_three_patti_hand_score('[{"rank":14,"suit":1},{"rank":11,"suit":2},{"rank":8,"suit":3}]'::jsonb);
  v_heart := public.talkzy_three_patti_hand_score('[{"rank":14,"suit":2},{"rank":11,"suit":1},{"rank":8,"suit":3}]'::jsonb);
  IF NOT (v_spade > v_heart) THEN RAISE EXCEPTION 'THREE_PATTI_HIGH_CARD_SUIT_ORDER_FAILED'; END IF;

  v_club_trail := public.talkzy_three_patti_hand_score('[{"rank":14,"suit":1},{"rank":14,"suit":2},{"rank":14,"suit":4}]'::jsonb);
  v_diamond_trail := public.talkzy_three_patti_hand_score('[{"rank":14,"suit":1},{"rank":14,"suit":2},{"rank":14,"suit":3}]'::jsonb);
  IF NOT (v_club_trail > v_diamond_trail) THEN RAISE EXCEPTION 'THREE_PATTI_TRAIL_SUIT_ORDER_FAILED'; END IF;
END
$verify$;
