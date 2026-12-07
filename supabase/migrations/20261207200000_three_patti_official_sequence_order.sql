do $$
declare v_def text;
begin
  select pg_get_functiondef('public.talkzy_three_patti_hand_score(jsonb)'::regprocedure) into v_def;
  if position('v_high := case when v_ranks=ARRAY[14,3,2] then 3 else v_ranks[1] end;' in v_def)=0 then
    raise exception 'Expected Teen Patti straight scoring expression not found';
  end if;
  v_def := replace(
    v_def,
    'v_high := case when v_ranks=ARRAY[14,3,2] then 3 else v_ranks[1] end;',
    'v_high := case when v_ranks=ARRAY[14,13,12] then 15 when v_ranks=ARRAY[14,3,2] then 14 else v_ranks[1] end;'
  );
  execute v_def;
end $$;