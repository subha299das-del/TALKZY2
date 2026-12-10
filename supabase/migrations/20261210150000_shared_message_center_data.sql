-- Shared Message Center data sources for main Message and in-room Message views.
-- Both screens read the same account-scoped rows; presentation remains independent.

create table if not exists public.talkzy_official_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists talkzy_official_announcements_feed_idx
  on public.talkzy_official_announcements (published, published_at desc, created_at desc);

alter table public.talkzy_official_announcements enable row level security;
drop policy if exists talkzy_official_announcements_read_published on public.talkzy_official_announcements;
create policy talkzy_official_announcements_read_published
  on public.talkzy_official_announcements for select to authenticated
  using (published = true);

create table if not exists public.talkzy_moment_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  moment_id uuid,
  event_type text not null check (event_type in ('like','comment','mention')),
  body text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists talkzy_moment_notifications_recipient_idx
  on public.talkzy_moment_notifications (recipient_id, created_at desc);

alter table public.talkzy_moment_notifications enable row level security;
drop policy if exists talkzy_moment_notifications_read_own on public.talkzy_moment_notifications;
create policy talkzy_moment_notifications_read_own
  on public.talkzy_moment_notifications for select to authenticated
  using (recipient_id = auth.uid());

create table if not exists public.talkzy_friend_requests (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint talkzy_friend_request_not_self check (sender_id <> recipient_id)
);

create unique index if not exists talkzy_friend_requests_one_pending_pair
  on public.talkzy_friend_requests (least(sender_id, recipient_id), greatest(sender_id, recipient_id))
  where status = 'pending';
create index if not exists talkzy_friend_requests_recipient_idx
  on public.talkzy_friend_requests (recipient_id, status, created_at desc);
create index if not exists talkzy_friend_requests_sender_idx
  on public.talkzy_friend_requests (sender_id, status, created_at desc);

create table if not exists public.talkzy_friendships (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references auth.users(id) on delete cascade,
  user_high uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint talkzy_friendships_ordered_pair check (user_low < user_high),
  unique (user_low, user_high)
);

alter table public.talkzy_friend_requests enable row level security;
alter table public.talkzy_friendships enable row level security;

drop policy if exists talkzy_friend_requests_read_participant on public.talkzy_friend_requests;
create policy talkzy_friend_requests_read_participant
  on public.talkzy_friend_requests for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());

drop policy if exists talkzy_friend_requests_create_self on public.talkzy_friend_requests;
create policy talkzy_friend_requests_create_self
  on public.talkzy_friend_requests for insert to authenticated
  with check (sender_id = auth.uid() and sender_id <> recipient_id and status = 'pending');

drop policy if exists talkzy_friend_requests_update_recipient on public.talkzy_friend_requests;
create policy talkzy_friend_requests_update_recipient
  on public.talkzy_friend_requests for update to authenticated
  using (recipient_id = auth.uid() and status = 'pending')
  with check (recipient_id = auth.uid() and status in ('accepted','declined'));

drop policy if exists talkzy_friendships_read_participant on public.talkzy_friendships;
create policy talkzy_friendships_read_participant
  on public.talkzy_friendships for select to authenticated
  using (user_low = auth.uid() or user_high = auth.uid());

create or replace function public.talkzy_guard_friend_request_update()
returns trigger
language plpgsql
set search_path = public
as $
begin
  if new.sender_id <> old.sender_id or new.recipient_id <> old.recipient_id then
    raise exception 'Friend request participants cannot be changed';
  end if;
  if old.status <> 'pending' or new.status not in ('accepted','declined') then
    raise exception 'Only a pending friend request can be accepted or declined';
  end if;
  new.updated_at := now();
  return new;
end;
$;

drop trigger if exists talkzy_friend_request_immutable_participants on public.talkzy_friend_requests;
create trigger talkzy_friend_request_immutable_participants
  before update on public.talkzy_friend_requests
  for each row execute function public.talkzy_guard_friend_request_update();

create or replace function public.talkzy_create_friendship_after_accept()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status = 'accepted' and old.status = 'pending' then
    insert into public.talkzy_friendships (user_low, user_high)
    values (least(new.sender_id, new.recipient_id), greatest(new.sender_id, new.recipient_id))
    on conflict (user_low, user_high) do nothing;
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists talkzy_friend_request_accept_friendship on public.talkzy_friend_requests;
create trigger talkzy_friend_request_accept_friendship
  before update of status on public.talkzy_friend_requests
  for each row execute function public.talkzy_create_friendship_after_accept();

create table if not exists public.talkzy_direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  constraint talkzy_direct_message_not_self check (sender_id <> recipient_id)
);

create index if not exists talkzy_direct_messages_pair_idx
  on public.talkzy_direct_messages (sender_id, recipient_id, created_at desc);
create index if not exists talkzy_direct_messages_recipient_idx
  on public.talkzy_direct_messages (recipient_id, created_at desc);

alter table public.talkzy_direct_messages enable row level security;
drop policy if exists talkzy_direct_messages_read_participant on public.talkzy_direct_messages;
create policy talkzy_direct_messages_read_participant
  on public.talkzy_direct_messages for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());

drop policy if exists talkzy_direct_messages_send_to_friend on public.talkzy_direct_messages;
create policy talkzy_direct_messages_send_to_friend
  on public.talkzy_direct_messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.talkzy_friendships f
      where (f.user_low = sender_id and f.user_high = recipient_id)
         or (f.user_high = sender_id and f.user_low = recipient_id)
    )
  );

drop policy if exists talkzy_direct_messages_mark_received_read on public.talkzy_direct_messages;
create policy talkzy_direct_messages_mark_received_read
  on public.talkzy_direct_messages for update to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

revoke all on public.talkzy_official_announcements from anon, authenticated;
revoke all on public.talkzy_moment_notifications from anon, authenticated;
revoke all on public.talkzy_friend_requests from anon, authenticated;
revoke all on public.talkzy_friendships from anon, authenticated;
revoke all on public.talkzy_direct_messages from anon, authenticated;

grant select on public.talkzy_official_announcements to authenticated;
grant select on public.talkzy_moment_notifications to authenticated;
grant select, insert on public.talkzy_friend_requests to authenticated;
grant update (status) on public.talkzy_friend_requests to authenticated;
grant select on public.talkzy_friendships to authenticated;
grant select, insert on public.talkzy_direct_messages to authenticated;
grant update (read_at) on public.talkzy_direct_messages to authenticated;

do $$
declare
  table_name text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach table_name in array array[
      'talkzy_official_announcements',
      'talkzy_moment_notifications',
      'talkzy_friend_requests',
      'talkzy_friendships',
      'talkzy_direct_messages'
    ]
    loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
        execute format('alter publication supabase_realtime add table public.%I', table_name);
      end if;
    end loop;
  end if;
end;
$$;
