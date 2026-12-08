create or replace function public.talkzy_lock_published_room_activity_poster()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status='published' and old.starts_at is not null and old.starts_at<=now() then
    if new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.poster_url is distinct from old.poster_url
       or new.starts_at is distinct from old.starts_at
       or new.ends_at is distinct from old.ends_at then
      raise exception 'ROOM_ACTIVITY_STARTED_LOCKED';
    end if;
    if new.status is distinct from old.status
       and not (new.status='completed' and old.ends_at is not null and old.ends_at<=now()) then
      raise exception 'ROOM_ACTIVITY_STARTED_LOCKED';
    end if;
  end if;
  if old.status='published' and new.starts_at is not null and new.starts_at<=now()
     and (new.title is distinct from old.title or new.description is distinct from old.description
       or new.poster_url is distinct from old.poster_url or new.starts_at is distinct from old.starts_at
       or new.ends_at is distinct from old.ends_at) then
    raise exception 'ROOM_ACTIVITY_STARTED_LOCKED';
  end if;
  if old.status in ('completed','cancelled') and new is distinct from old then
    raise exception 'ROOM_ACTIVITY_FINAL_LOCKED';
  end if;
  new.updated_at:=now();
  return new;
end;
$$;
