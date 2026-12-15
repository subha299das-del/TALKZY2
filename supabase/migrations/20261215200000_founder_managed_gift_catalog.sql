create table if not exists public.talkzy_gift_catalog (
  gift_key text primary key,
  gift_name text not null unique,
  category text not null check (category in ('Popular','Luxury','Love','Special')),
  image_url text,
  room_price bigint not null default 20 check (room_price = 20),
  moment_price bigint not null default 60000 check (moment_price = 60000),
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

alter table public.talkzy_gift_catalog enable row level security;
drop policy if exists "Authenticated users can read active gifts" on public.talkzy_gift_catalog;
create policy "Authenticated users can read active gifts"
  on public.talkzy_gift_catalog for select to authenticated using (active = true);
revoke insert, update, delete on public.talkzy_gift_catalog from anon, authenticated;
grant select on public.talkzy_gift_catalog to authenticated;
grant all on public.talkzy_gift_catalog to service_role;

create or replace function public.talkzy_moment_send_gift(
  p_moment_id uuid, p_gift_name text, p_quantity integer
) returns jsonb
language plpgsql security definer set search_path = ''
as $function$
declare
  v_sender uuid := auth.uid();
  v_recipient uuid;
  v_balance bigint;
  v_total bigint;
  v_gift_id uuid;
  v_new_balance bigint;
begin
  if v_sender is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode = '42501'; end if;
  if p_moment_id is null or p_quantity is null or p_quantity < 1 or p_quantity > 7777 then
    raise exception 'INVALID_GIFT';
  end if;
  if not exists (
    select 1 from public.talkzy_gift_catalog
    where gift_name = p_gift_name and active = true
  ) then raise exception 'INVALID_GIFT'; end if;
  select m.author_id into v_recipient from public.talkzy_moments m where m.id = p_moment_id for update;
  if not found then raise exception 'MOMENT_NOT_FOUND'; end if;
  if v_recipient = v_sender then raise exception 'CANNOT_GIFT_OWN_MOMENT'; end if;
  v_total := p_quantity::bigint * 60000;
  insert into public.talkzy_wallets(user_id,balance) values(v_sender,0) on conflict(user_id) do nothing;
  select w.balance into v_balance from public.talkzy_wallets w where w.user_id = v_sender for update;
  if coalesce(v_balance,0) < v_total then raise exception 'INSUFFICIENT_COINS'; end if;
  update public.talkzy_wallets set balance = balance - v_total, updated_at = now()
    where user_id = v_sender returning balance into v_new_balance;
  insert into public.talkzy_moment_gifts
    (moment_id,sender_id,recipient_id,gift_name,quantity,unit_price,total_coins)
  values(p_moment_id,v_sender,v_recipient,p_gift_name,p_quantity,60000,v_total)
  returning id into v_gift_id;
  insert into public.talkzy_coin_ledger(user_id,amount,balance_after,event_type,reference_id,note)
  values(v_sender,-v_total,v_new_balance,'moment_gift_send',v_gift_id,p_gift_name || ' x' || p_quantity || ' sent on Moment');
  update public.talkzy_moments set gift_count = gift_count + p_quantity where id = p_moment_id;
  return jsonb_build_object('success',true,'gift_id',v_gift_id,'recipient_id',v_recipient,
    'gift_name',p_gift_name,'quantity',p_quantity,'total_coins',v_total,'balance',v_new_balance);
end;
$function$;
revoke all on function public.talkzy_moment_send_gift(uuid,text,integer) from public;
grant execute on function public.talkzy_moment_send_gift(uuid,text,integer) to authenticated;
