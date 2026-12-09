update public.talkzy_room_coin_rules
set weekly_limit = case trophy_min
  when 120000000 then 20000000
  when 400000000 then 22000000
  when 1200000000 then 24000000
  when 2400000000 then 26000000
  else weekly_limit
end
where trophy_min in (120000000, 400000000, 1200000000, 2400000000);
