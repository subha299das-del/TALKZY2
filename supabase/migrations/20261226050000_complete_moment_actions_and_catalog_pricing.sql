-- Complete Moment actions, reliable gift pricing, and safe reporting/reposts.
alter table public.talkzy_moments
  add column if not exists repost_count integer not null default 0,
  add column if not exists deleted_at timestamptz;

create table if not exists public.talkzy_gift_catalog (
  gift_key text primary key,
  gift_name text not null unique,
  category text not null check (category in ('Popular','Luxury','Love','Special')),
  image_url text,
  room_price bigint not null default 20 check (room_price = 20),
  moment_price bigint not null default 60000 check (moment_price > 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

insert into public.talkzy_gift_catalog
  (gift_key,gift_name,category,room_price,moment_price,active,sort_order)
values
  ('rose','Rose','Popular',20,60000,true,1),
  ('heart','Heart','Love',20,60000,true,2),
  ('diamond','Diamond','Luxury',20,60000,true,3),
  ('cake','Cake','Special',20,60000,true,4),
  ('guitar','Guitar','Special',20,60000,true,5),
  ('crown','Crown','Luxury',20,60000,true,6),
  ('car','Car','Luxury',20,60000,true,7),
  ('gift_box','Gift Box','Popular',20,60000,true,8)
on conflict (gift_key) do nothing;

alter table public.talkzy_gift_catalog
  drop constraint if exists talkzy_gift_catalog_moment_price_check;
alter table public.talkzy_gift_catalog
  add constraint talkzy_gift_catalog_moment_price_positive check (moment_price > 0);

alter table public.talkzy_moment_gifts
  drop constraint if exists talkzy_moment_gifts_gift_name_check,
  drop constraint if exists talkzy_moment_gifts_unit_price_check,
  drop constraint if exists talkzy_moment_gifts_total_coins_check,
  drop constraint if exists talkzy_moment_gifts_check;

alter table public.talkzy_moment_gifts
  add constraint talkzy_moment_gifts_unit_price_positive check (unit_price > 0),
  add constraint talkzy_moment_gifts_total_matches_quantity check (total_coins = quantity * unit_price);

create table if not exists public.talkzy_moment_reposts (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid not null references public.talkzy_moments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint talkzy_moment_reposts_unique unique (moment_id,user_id)
);
create index if not exists talkzy_moment_reposts_user_idx
  on public.talkzy_moment_reposts(user_id,created_at desc);
alter table public.talkzy_moment_reposts enable row level security;
drop policy if exists talkzy_moment_reposts_read on public.talkzy_moment_reposts;
create policy talkzy_moment_reposts_read on public.talkzy_moment_reposts
  for select to authenticated using (true);
drop policy if exists talkzy_moment_reposts_insert_own on public.talkzy_moment_reposts;
create policy talkzy_moment_reposts_insert_own on public.talkzy_moment_reposts
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists talkzy_moment_reposts_delete_own on public.talkzy_moment_reposts;
create policy talkzy_moment_reposts_delete_own on public.talkzy_moment_reposts
  for delete to authenticated using (user_id = auth.uid());
grant select,insert,delete on public.talkzy_moment_reposts to authenticated;
revoke all on public.talkzy_moment_reposts from anon;

create or replace function public.talkzy_refresh_moment_repost_count()
returns trigger language plpgsql security definer set search_path = public
as $$
declare target_id uuid;
begin
  target_id := coalesce(new.moment_id,old.moment_id);
  update public.talkzy_moments
    set repost_count = (select count(*) from public.talkzy_moment_reposts where moment_id=target_id)
    where id=target_id;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.talkzy_refresh_moment_repost_count() from public,anon,authenticated;
drop trigger if exists talkzy_moment_repost_count on public.talkzy_moment_reposts;
create trigger talkzy_moment_repost_count after insert or delete on public.talkzy_moment_reposts
for each row execute function public.talkzy_refresh_moment_repost_count();

create table if not exists public.talkzy_moment_reports (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid not null references public.talkzy_moments(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('Spam','Harassment','Inappropriate content','Scam','Other')),
  details text not null default '' check (length(details) <= 1000),
  status text not null default 'pending' check (status in ('pending','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  constraint talkzy_moment_reports_once unique (moment_id,reporter_id)
);
create index if not exists talkzy_moment_reports_status_idx
  on public.talkzy_moment_reports(status,created_at desc);
alter table public.talkzy_moment_reports enable row level security;
drop policy if exists talkzy_moment_reports_insert_own on public.talkzy_moment_reports;
create policy talkzy_moment_reports_insert_own on public.talkzy_moment_reports
  for insert to authenticated with check (reporter_id=auth.uid());
drop policy if exists talkzy_moment_reports_read_own on public.talkzy_moment_reports;
create policy talkzy_moment_reports_read_own on public.talkzy_moment_reports
  for select to authenticated using (reporter_id=auth.uid());
grant select,insert on public.talkzy_moment_reports to authenticated;
revoke all on public.talkzy_moment_reports from anon;
revoke update,delete on public.talkzy_moment_reports from authenticated;

-- The active founder-managed catalogue is the only price/name authority.
drop function if exists public.talkzy_moment_send_gift(uuid,text,integer);
create function public.talkzy_moment_send_gift(
  p_moment_id uuid, p_gift_name text, p_quantity integer, p_sender_id uuid
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_sender uuid := p_sender_id;
  v_recipient uuid;
  v_balance bigint;
  v_unit_price bigint;
  v_total bigint;
  v_gift_id uuid;
  v_new_balance bigint;
begin
  if v_sender is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='42501'; end if;
  if p_moment_id is null or p_quantity is null or p_quantity < 1 or p_quantity > 7777
     or p_gift_name is null or length(p_gift_name)>80 then
    raise exception 'INVALID_GIFT';
  end if;
  select moment_price into v_unit_price
    from public.talkzy_gift_catalog
    where gift_name=p_gift_name and active=true;
  if not found or v_unit_price is null or v_unit_price < 1 then
    raise exception 'INVALID_GIFT';
  end if;
  select author_id into v_recipient from public.talkzy_moments
    where id=p_moment_id for update;
  if not found then raise exception 'MOMENT_NOT_FOUND'; end if;
  if v_recipient=v_sender then raise exception 'CANNOT_GIFT_OWN_MOMENT'; end if;
  v_total := p_quantity::bigint * v_unit_price;
  if v_total > 9223372036854775807 then raise exception 'INVALID_GIFT'; end if;
  insert into public.talkzy_wallets(user_id,balance) values(v_sender,0)
    on conflict(user_id) do nothing;
  select balance into v_balance from public.talkzy_wallets
    where user_id=v_sender for update;
  if coalesce(v_balance,0)<v_total then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance=balance-v_total,updated_at=now()
    where user_id=v_sender returning balance into v_new_balance;
  insert into public.talkzy_moment_gifts
    (moment_id,sender_id,recipient_id,gift_name,quantity,unit_price,total_coins)
    values(p_moment_id,v_sender,v_recipient,p_gift_name,p_quantity,v_unit_price,v_total)
    returning id into v_gift_id;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
    values(v_sender,-v_total,v_new_balance,'moment_gift_send',v_gift_id,
      p_gift_name || ' x' || p_quantity || ' sent on Moment');
  update public.talkzy_moments set gift_count=gift_count+p_quantity where id=p_moment_id;
  return jsonb_build_object('success',true,'gift_id',v_gift_id,'recipient_id',v_recipient,
    'gift_name',p_gift_name,'quantity',p_quantity,'unit_price',v_unit_price,
    'total_coins',v_total,'balance',v_new_balance);
end;
$function$;
revoke all on function public.talkzy_moment_send_gift(uuid,text,integer,uuid) from public,anon,authenticated;
