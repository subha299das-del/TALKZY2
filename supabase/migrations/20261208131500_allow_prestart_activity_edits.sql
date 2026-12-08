create or replace function public.talkzy_lock_published_room_activity_poster()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status in ('completed','cancelled')
     and new.poster_url is distinct from old.poster_url then
    raise exception 'PUBLISHED_POSTER_LOCKED';
  end if;
  if old.status='published'
     and old.starts_at is not null and old.starts_at<=now()
     and new.poster_url is distinct from old.poster_url then
    raise exception 'PUBLISHED_POSTER_LOCKED';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
