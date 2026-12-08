alter table public.talkzy_rooms
  add column if not exists room_exp bigint not null default 0 check (room_exp >= 0),
  add column if not exists room_level smallint not null default 1 check (room_level between 1 and 6),
  add column if not exists room_level_updated_at timestamptz not null default now();

create or replace function public.talkzy_room_level_from_exp(p_exp bigint)
returns smallint
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    when greatest(coalesce(p_exp,0),0) >= 9999766945 then 6
    when greatest(coalesce(p_exp,0),0) >= 1199766945 then 5
    when greatest(coalesce(p_exp,0),0) >= 126694500 then 4
    when greatest(coalesce(p_exp,0),0) >= 12669450 then 3
    when greatest(coalesce(p_exp,0),0) >= 1266945 then 2
    else 1
  end::smallint;
$$;

create or replace function public.talkzy_room_level_on_gift()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.total_coins is null or new.total_coins <= 0 then
    raise exception 'INVALID_ROOM_LEVEL_EXP';
  end if;
  update public.talkzy_rooms
     set room_exp = room_exp + new.total_coins,
         room_level = public.talkzy_room_level_from_exp(room_exp + new.total_coins),
         room_level_updated_at = now()
   where id = new.room_id;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;
  return new;
end;
$$;

drop trigger if exists talkzy_room_level_after_gift on public.talkzy_room_gift_transactions;
create trigger talkzy_room_level_after_gift
after insert on public.talkzy_room_gift_transactions
for each row execute function public.talkzy_room_level_on_gift();

update public.talkzy_rooms r
set room_exp = x.exp,
    room_level = public.talkzy_room_level_from_exp(x.exp),
    room_level_updated_at = now()
from (
  select r2.id, coalesce(sum(g.total_coins),0)::bigint as exp
  from public.talkzy_rooms r2
  left join public.talkzy_room_gift_transactions g on g.room_id = r2.id
  group by r2.id
) x
where r.id = x.id;

revoke all on function public.talkzy_room_level_from_exp(bigint) from public, anon, authenticated;
revoke all on function public.talkzy_room_level_on_gift() from public, anon, authenticated;
