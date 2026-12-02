-- Strict TALKZY security foundation: private device, restriction, event and rate-limit storage.
create table if not exists public.talkzy_security_devices (
  user_id uuid not null references auth.users(id) on delete cascade,
  device_hash text not null check (length(device_hash) = 64),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  last_ip_hash text,
  primary key (user_id, device_hash)
);

create table if not exists public.talkzy_security_blocks (
  id uuid primary key default gen_random_uuid(),
  principal_type text not null check (principal_type in ('user','device','owner')),
  principal_hash text not null check (length(principal_hash) = 64),
  reason text not null check (length(reason) between 8 and 500),
  severity text not null default 'high' check (severity in ('high','critical')),
  active boolean not null default true,
  evidence jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by text
);

create index if not exists talkzy_security_blocks_lookup_idx
  on public.talkzy_security_blocks(principal_hash, active, expires_at);

create table if not exists public.talkzy_security_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  device_hash text,
  ip_hash text,
  event_type text not null check (length(event_type) between 3 and 80),
  severity text not null default 'low' check (severity in ('low','medium','high','critical')),
  route text,
  method text,
  http_status integer,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists talkzy_security_events_created_idx
  on public.talkzy_security_events(created_at desc);
create index if not exists talkzy_security_events_user_idx
  on public.talkzy_security_events(user_id, created_at desc);
create index if not exists talkzy_security_events_device_idx
  on public.talkzy_security_events(device_hash, created_at desc);

create table if not exists public.talkzy_security_rate_limits (
  scope text not null check (length(scope) between 2 and 40),
  principal_hash text not null check (length(principal_hash) = 64),
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default now(),
  primary key (scope, principal_hash)
);

alter table public.talkzy_security_devices enable row level security;
alter table public.talkzy_security_blocks enable row level security;
alter table public.talkzy_security_events enable row level security;
alter table public.talkzy_security_rate_limits enable row level security;

revoke all on public.talkzy_security_devices from public, anon, authenticated;
revoke all on public.talkzy_security_blocks from public, anon, authenticated;
revoke all on public.talkzy_security_events from public, anon, authenticated;
revoke all on public.talkzy_security_rate_limits from public, anon, authenticated;

grant all on public.talkzy_security_devices to service_role;
grant all on public.talkzy_security_blocks to service_role;
grant all on public.talkzy_security_events to service_role;
grant all on public.talkzy_security_rate_limits to service_role;

create or replace function public.talkzy_security_check_rate_limit(
  p_scope text,
  p_principal_hash text,
  p_window_seconds integer,
  p_limit integer
) returns table(allowed boolean, request_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  if p_scope is null or length(p_scope) < 2 or length(p_scope) > 40
     or p_principal_hash is null or length(p_principal_hash) <> 64
     or p_window_seconds < 1 or p_window_seconds > 3600
     or p_limit < 1 or p_limit > 10000 then
    raise exception 'INVALID_RATE_LIMIT_ARGUMENTS';
  end if;

  insert into public.talkzy_security_rate_limits as current_limit
    (scope, principal_hash, window_started_at, request_count, updated_at)
  values (p_scope, p_principal_hash, clock_timestamp(), 1, clock_timestamp())
  on conflict (scope, principal_hash) do update
    set window_started_at = case
          when current_limit.window_started_at <= clock_timestamp() - make_interval(secs => p_window_seconds)
          then clock_timestamp()
          else current_limit.window_started_at
        end,
        request_count = case
          when current_limit.window_started_at <= clock_timestamp() - make_interval(secs => p_window_seconds)
          then 1
          else current_limit.request_count + 1
        end,
        updated_at = clock_timestamp()
  returning request_count into v_count;

  return query select (v_count <= p_limit), v_count;
end;
$$;

revoke all on function public.talkzy_security_check_rate_limit(text,text,integer,integer) from public, anon, authenticated;
grant execute on function public.talkzy_security_check_rate_limit(text,text,integer,integer) to service_role;
