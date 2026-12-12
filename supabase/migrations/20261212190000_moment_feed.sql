-- TALKZY Moment feed: posts, likes, comments and topic memberships.
create table if not exists public.talkzy_moments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'TALKZY User',
  author_avatar text,
  body text not null default '',
  media_urls text[] not null default '{}',
  topic text,
  like_count integer not null default 0,
  comment_count integer not null default 0,
  created_at timestamptz not null default now(),
  constraint talkzy_moment_content_required check (length(trim(body)) > 0 or cardinality(media_urls) > 0),
  constraint talkzy_moment_body_length check (length(body) <= 5000),
  constraint talkzy_moment_media_limit check (cardinality(media_urls) <= 4)
);
create index if not exists talkzy_moments_feed_idx on public.talkzy_moments (created_at desc);
create index if not exists talkzy_moments_author_idx on public.talkzy_moments (author_id, created_at desc);
alter table public.talkzy_moments enable row level security;
drop policy if exists talkzy_moments_read_authenticated on public.talkzy_moments;
create policy talkzy_moments_read_authenticated on public.talkzy_moments for select to authenticated using (true);
drop policy if exists talkzy_moments_insert_own on public.talkzy_moments;
create policy talkzy_moments_insert_own on public.talkzy_moments for insert to authenticated with check (author_id = auth.uid());
drop policy if exists talkzy_moments_update_own on public.talkzy_moments;
create policy talkzy_moments_update_own on public.talkzy_moments for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists talkzy_moments_delete_own on public.talkzy_moments;
create policy talkzy_moments_delete_own on public.talkzy_moments for delete to authenticated using (author_id = auth.uid());

create table if not exists public.talkzy_moment_likes (
  moment_id uuid not null references public.talkzy_moments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (moment_id, user_id)
);
create index if not exists talkzy_moment_likes_user_idx on public.talkzy_moment_likes (user_id, moment_id);
alter table public.talkzy_moment_likes enable row level security;
drop policy if exists talkzy_moment_likes_read on public.talkzy_moment_likes;
create policy talkzy_moment_likes_read on public.talkzy_moment_likes for select to authenticated using (true);
drop policy if exists talkzy_moment_likes_insert_own on public.talkzy_moment_likes;
create policy talkzy_moment_likes_insert_own on public.talkzy_moment_likes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists talkzy_moment_likes_delete_own on public.talkzy_moment_likes;
create policy talkzy_moment_likes_delete_own on public.talkzy_moment_likes for delete to authenticated using (user_id = auth.uid());

create table if not exists public.talkzy_moment_comments (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid not null references public.talkzy_moments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null default 'TALKZY User',
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists talkzy_moment_comments_feed_idx on public.talkzy_moment_comments (moment_id, created_at);
alter table public.talkzy_moment_comments enable row level security;
drop policy if exists talkzy_moment_comments_read on public.talkzy_moment_comments;
create policy talkzy_moment_comments_read on public.talkzy_moment_comments for select to authenticated using (true);
drop policy if exists talkzy_moment_comments_insert_own on public.talkzy_moment_comments;
create policy talkzy_moment_comments_insert_own on public.talkzy_moment_comments for insert to authenticated with check (user_id = auth.uid());
drop policy if exists talkzy_moment_comments_delete_own on public.talkzy_moment_comments;
create policy talkzy_moment_comments_delete_own on public.talkzy_moment_comments for delete to authenticated using (user_id = auth.uid());

create or replace function public.talkzy_refresh_moment_counts()
returns trigger language plpgsql security definer set search_path = public
as $$
declare target_id uuid;
begin
  target_id := coalesce(new.moment_id, old.moment_id);
  update public.talkzy_moments m
  set like_count = (select count(*) from public.talkzy_moment_likes l where l.moment_id = target_id),
      comment_count = (select count(*) from public.talkzy_moment_comments c where c.moment_id = target_id)
  where m.id = target_id;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.talkzy_refresh_moment_counts() from public, anon, authenticated;
drop trigger if exists talkzy_moment_like_count on public.talkzy_moment_likes;
create trigger talkzy_moment_like_count after insert or delete on public.talkzy_moment_likes
for each row execute function public.talkzy_refresh_moment_counts();
drop trigger if exists talkzy_moment_comment_count on public.talkzy_moment_comments;
create trigger talkzy_moment_comment_count after insert or delete on public.talkzy_moment_comments
for each row execute function public.talkzy_refresh_moment_counts();

create table if not exists public.talkzy_moment_topic_members (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_name text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, topic_name)
);
alter table public.talkzy_moment_topic_members enable row level security;
drop policy if exists talkzy_moment_topic_members_read on public.talkzy_moment_topic_members;
create policy talkzy_moment_topic_members_read on public.talkzy_moment_topic_members for select to authenticated using (true);
drop policy if exists talkzy_moment_topic_members_insert_own on public.talkzy_moment_topic_members;
create policy talkzy_moment_topic_members_insert_own on public.talkzy_moment_topic_members for insert to authenticated with check (user_id = auth.uid());
drop policy if exists talkzy_moment_topic_members_delete_own on public.talkzy_moment_topic_members;
create policy talkzy_moment_topic_members_delete_own on public.talkzy_moment_topic_members for delete to authenticated using (user_id = auth.uid());

revoke all on public.talkzy_moments, public.talkzy_moment_likes, public.talkzy_moment_comments, public.talkzy_moment_topic_members from anon;
grant select, insert, update, delete on public.talkzy_moments to authenticated;
grant select, insert, delete on public.talkzy_moment_likes to authenticated;
grant select, insert, delete on public.talkzy_moment_comments to authenticated;
grant select, insert, delete on public.talkzy_moment_topic_members to authenticated;

create table if not exists public.talkzy_moment_follows (
  follower_id uuid not null references auth.users(id) on delete cascade,
  followed_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint talkzy_moment_follow_not_self check (follower_id <> followed_id)
);
alter table public.talkzy_moment_follows enable row level security;
drop policy if exists talkzy_moment_follows_read on public.talkzy_moment_follows;
create policy talkzy_moment_follows_read on public.talkzy_moment_follows for select to authenticated using (true);
drop policy if exists talkzy_moment_follows_insert_own on public.talkzy_moment_follows;
create policy talkzy_moment_follows_insert_own on public.talkzy_moment_follows for insert to authenticated with check (follower_id = auth.uid());
drop policy if exists talkzy_moment_follows_delete_own on public.talkzy_moment_follows;
create policy talkzy_moment_follows_delete_own on public.talkzy_moment_follows for delete to authenticated using (follower_id = auth.uid());
revoke all on public.talkzy_moment_follows from anon;
grant select, insert, delete on public.talkzy_moment_follows to authenticated;
