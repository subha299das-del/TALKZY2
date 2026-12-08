
alter table public.talkzy_rooms
  alter column room_level set default 0,
  add column if not exists room_exp_coin_remainder smallint not null default 0 check (room_exp_coin_remainder between 0 and 9),
  add column if not exists room_level_expires_at timestamptz,
  add column if not exists room_level_cycle_started_at timestamptz;

create or replace function public.talkzy_room_level_required_exp(p_level smallint)
returns bigint
language sql
immutable
set search_path = public, pg_temp
as $$
  select case p_level
    when 1 then 1266945::bigint
    when 2 then 14766945::bigint
    when 3 then 44766945::bigint
    when 4 then 299766945::bigint
    when 5 then 1199766945::bigint
    when 6 then 2999766945::bigint
    else 0::bigint
  end;
$$;

create or replace function public.talkzy_room_level_on_gift()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_level smallint;
  v_exp bigint;
  v_remainder integer;
  v_coins bigint;
  v_next_level smallint;
  v_now timestamptz := now();
begin
  if new.total_coins is null or new.total_coins <= 0 then
    raise exception 'INVALID_ROOM_LEVEL_EXP';
  end if;

  select room_level, room_exp, room_exp_coin_remainder, room_level_expires_at
    into v_level, v_exp, v_remainder, v_now
    from public.talkzy_rooms
   where id = new.room_id
   for update;

  if not found then raise exception 'ROOM_NOT_FOUND'; end if;

  v_now := now();
  v_level := coalesce(v_level,0);
  v_exp := coalesce(v_exp,0);
  v_remainder := coalesce(v_remainder,0);

  if v_level > 0 and (select room_level_expires_at from public.talkzy_rooms where id = new.room_id) <= v_now then
    if v_level > 1 and v_exp < public.talkzy_room_level_required_exp(v_level) then
      v_level := 1;
    end if;
    v_exp := 0;
    v_remainder := 0;
  end if;

  v_coins := v_remainder + new.total_coins;
  v_exp := v_exp + (v_coins / 10);
  v_remainder := (v_coins % 10)::integer;

  v_next_level := v_level;
  for i in (v_level + 1)..6 loop
    if v_exp >= public.talkzy_room_level_required_exp(i::smallint) then
      v_next_level := i::smallint;
    end if;
  end loop;

  if v_next_level > v_level then
    v_level := v_next_level;
    v_exp := 0;
    v_remainder := 0;
    update public.talkzy_rooms
       set room_level = v_level,
           room_exp = v_exp,
           room_exp_coin_remainder = v_remainder,
           room_level_cycle_started_at = v_now,
           room_level_expires_at = v_now + interval '30 days',
           room_level_updated_at = v_now
     where id = new.room_id;
  else
    update public.talkzy_rooms
       set room_level = v_level,
           room_exp = v_exp,
           room_exp_coin_remainder = v_remainder,
           room_level_cycle_started_at = case when v_level > 0 and room_level_cycle_started_at is null then v_now else room_level_cycle_started_at end,
           room_level_expires_at = case when v_level > 0 and room_level_expires_at is null then v_now + interval '30 days' else room_level_expires_at end,
           room_level_updated_at = v_now
     where id = new.room_id;
  end if;

  return new;
end;
$$;

drop trigger if exists talkzy_room_level_after_gift on public.talkzy_room_gift_transactions;
create trigger talkzy_room_level_after_gift
after insert on public.talkzy_room_gift_transactions
for each row execute function public.talkzy_room_level_on_gift();

create or replace function public.talkzy_room_level_process_expiry(p_room_id uuid)
returns table(room_id uuid, room_level smallint, room_exp bigint, room_exp_coin_remainder smallint, room_level_expires_at timestamptz, room_level_updated_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := auth.uid();
  v_room public.talkzy_rooms%rowtype;
begin
  if v_user is null then raise exception 'AUTH_REQUIRED'; end if;
  select * into v_room from public.talkzy_rooms where id = p_room_id for update;
  if not found then raise exception 'ROOM_NOT_FOUND'; end if;
  if not (
    v_room.owner_id = v_user
    or exists(select 1 from public.talkzy_room_members m where m.room_id=p_room_id and m.user_id=v_user)
    or exists(select 1 from public.talkzy_room_admins a where a.room_id=p_room_id and a.user_id=v_user)
    or exists(select 1 from public.talkzy_room_visitors v where v.room_id=p_room_id and v.user_id=v_user and v.last_seen_at > now()-interval '5 minutes')
  ) then raise exception 'ROOM_ACCESS_DENIED'; end if;

  if v_room.room_level > 0 and v_room.room_level_expires_at is not null and v_room.room_level_expires_at <= now() then
    update public.talkzy_rooms
       set room_level = case
             when v_room.room_level > 1 and v_room.room_exp < public.talkzy_room_level_required_exp(v_room.room_level) then 1
             else v_room.room_level
           end,
           room_exp = 0,
           room_exp_coin_remainder = 0,
           room_level_cycle_started_at = now(),
           room_level_expires_at = now() + interval '30 days',
           room_level_updated_at = now()
     where id = p_room_id
     returning * into v_room;
  end if;

  return query select v_room.id, v_room.room_level, v_room.room_exp, v_room.room_exp_coin_remainder, v_room.room_level_expires_at, v_room.room_level_updated_at;
end;
$$;

revoke all on function public.talkzy_room_level_required_exp(smallint) from public, anon, authenticated;
revoke all on function public.talkzy_room_level_on_gift() from public, anon, authenticated;
revoke all on function public.talkzy_room_level_process_expiry(uuid) from public, anon;
grant execute on function public.talkzy_room_level_process_expiry(uuid) to authenticated;

update public.talkzy_rooms r
set room_level = 0,
    room_exp = 0,
    room_exp_coin_remainder = 0,
    room_level_expires_at = null,
    room_level_cycle_started_at = null,
    room_level_updated_at = now()
where not exists(select 1 from public.talkzy_room_gift_transactions g where g.room_id=r.id)
  and coalesce(r.room_exp,0)=0;
