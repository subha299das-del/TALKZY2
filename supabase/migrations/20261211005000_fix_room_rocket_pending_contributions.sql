-- Pending rocket contributions belong to the next launch sequence.
-- The launch row is created only after the level target is reached, so a
-- foreign key to the launch row incorrectly rejects every pre-launch gift.
alter table public.talkzy_room_rocket_contributions
  drop constraint if exists talkzy_room_rocket_contributi_room_id_day_ist_launch_seque_fkey;

alter table public.talkzy_room_rocket_contributions
  add constraint talkzy_room_rocket_contributions_room_id_fkey
  foreign key (room_id) references public.talkzy_rooms(id) on delete cascade;
