-- Crash Rocket universal global rounds and immutable per-second audit trail.
-- Round results and owner criteria are stored server-side; no client-generated outcomes.
create table if not exists public.talkzy_crash_rocket_settings (
  singleton boolean primary key default true check (singleton),
  result_criteria jsonb,
  criteria_version bigint not null default 0,
  configured_by uuid references auth.users(id),
  configured_at timestamptz,
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.talkzy_crash_rocket_settings(singleton,enabled)
values(true,false) on conflict(singleton) do nothing;

create table if not exists public.talkzy_crash_rocket_rounds (
  id uuid primary key default gen_random_uuid(),
  round_number bigserial unique not null,
  daily_round_number integer not null,
  started_at timestamptz not null default clock_timestamp(),
  betting_closes_at timestamptz not null,
  flight_started_at timestamptz,
  crashed_at timestamptz,
  result_ends_at timestamptz,
  phase text not null check(phase in ('betting','flying','crashing','result','completed','blocked')),
  criteria_snapshot jsonb not null,
  criteria_version bigint not null,
  crash_multiplier numeric(12,4),
  result_locked_at timestamptz not null default clock_timestamp(),
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  check (betting_closes_at = started_at + interval '20 seconds'),
  check (result_ends_at is null or crashed_at is not null and result_ends_at = crashed_at + interval '5 seconds')
);
create index if not exists talkzy_crash_rocket_rounds_phase_idx
  on public.talkzy_crash_rocket_rounds(phase,round_number desc);
create index if not exists talkzy_crash_rocket_rounds_started_idx
  on public.talkzy_crash_rocket_rounds(started_at desc);

create table if not exists public.talkzy_crash_rocket_second_log (
  id bigserial primary key,
  round_id uuid not null references public.talkzy_crash_rocket_rounds(id) on delete restrict,
  second_at timestamptz not null,
  elapsed_seconds numeric(12,3) not null check(elapsed_seconds >= 0),
  phase text not null check(phase in ('betting','flying','crashing','result','completed')),
  multiplier numeric(12,4),
  total_bet bigint not null default 0 check(total_bet >= 0),
  active_bettors integer not null default 0 check(active_bettors >= 0),
  crash_multiplier numeric(12,4),
  created_at timestamptz not null default now(),
  unique(round_id,second_at)
);
create index if not exists talkzy_crash_rocket_second_log_round_idx
  on public.talkzy_crash_rocket_second_log(round_id,second_at);

create table if not exists public.talkzy_crash_rocket_bets (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_crash_rocket_rounds(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  amount bigint not null check(amount > 0),
  transfer_id uuid not null references public.talkzy_crash_rocket_transfers(id) on delete restrict,
  request_key text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists talkzy_crash_rocket_bets_round_user_idx
  on public.talkzy_crash_rocket_bets(round_id,user_id);

create table if not exists public.talkzy_crash_rocket_cashouts (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.talkzy_crash_rocket_rounds(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  cashout_multiplier numeric(12,4) not null check(cashout_multiplier >= 1),
  invested_amount bigint not null check(invested_amount > 0),
  payout_amount bigint not null check(payout_amount > 0),
  transfer_id uuid not null references public.talkzy_crash_rocket_transfers(id) on delete restrict,
  request_key text not null unique,
  collected_at timestamptz not null default now(),
  unique(round_id,user_id)
);
create index if not exists talkzy_crash_rocket_cashouts_round_idx
  on public.talkzy_crash_rocket_cashouts(round_id,payout_amount desc);

alter table public.talkzy_crash_rocket_settings enable row level security;
alter table public.talkzy_crash_rocket_rounds enable row level security;
alter table public.talkzy_crash_rocket_second_log enable row level security;
alter table public.talkzy_crash_rocket_bets enable row level security;
alter table public.talkzy_crash_rocket_cashouts enable row level security;
revoke all on public.talkzy_crash_rocket_settings,public.talkzy_crash_rocket_rounds,
 public.talkzy_crash_rocket_second_log,public.talkzy_crash_rocket_bets,
 public.talkzy_crash_rocket_cashouts from public,anon,authenticated;
grant all on public.talkzy_crash_rocket_settings,public.talkzy_crash_rocket_rounds,
 public.talkzy_crash_rocket_second_log,public.talkzy_crash_rocket_bets,
 public.talkzy_crash_rocket_cashouts to service_role;

-- Starts a single universal round. The trusted game service must supply a result
-- selected from the active Founder criteria. A missing/unusable criteria blocks play.
create or replace function public.talkzy_crash_rocket_start_round(
  p_crash_multiplier numeric,
  p_flight_seconds numeric
) returns jsonb
language plpgsql
set search_path=''
as $$
declare
  s public.talkzy_crash_rocket_settings;
  r public.talkzy_crash_rocket_rounds;
  v_now timestamptz:=clock_timestamp();
  v_day integer;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('talkzy_crash_rocket_global_round'));
  select * into s from public.talkzy_crash_rocket_settings where singleton=true for update;
  if not found or not s.enabled or s.result_criteria is null then
    raise exception 'FOUNDER_RESULT_CRITERIA_NOT_CONFIGURED';
  end if;
  if p_crash_multiplier is null or p_crash_multiplier < 1 or p_crash_multiplier > 100000
     or p_flight_seconds is null or p_flight_seconds < 0.1 or p_flight_seconds > 86400 then
    raise exception 'INVALID_SERVER_SELECTED_RESULT';
  end if;
  select * into r from public.talkzy_crash_rocket_rounds
    where phase not in ('completed','blocked') order by round_number desc limit 1;
  if found and r.result_ends_at is not null and r.result_ends_at>v_now then
    return jsonb_build_object('created',false,'round_id',r.id,'round_number',r.round_number,'phase',r.phase);
  end if;
  select count(*)::integer+1 into v_day from public.talkzy_crash_rocket_rounds
    where (started_at at time zone 'Asia/Kolkata')::date=(v_now at time zone 'Asia/Kolkata')::date;
  insert into public.talkzy_crash_rocket_rounds(
    daily_round_number,started_at,betting_closes_at,flight_started_at,crashed_at,
    result_ends_at,phase,criteria_snapshot,criteria_version,crash_multiplier
  ) values (
    v_day,v_now,v_now+interval '20 seconds',v_now+interval '20 seconds',
    v_now+interval '20 seconds'+make_interval(secs=>p_flight_seconds),
    v_now+interval '25 seconds'+make_interval(secs=>p_flight_seconds),
    'betting',s.result_criteria,s.criteria_version,p_crash_multiplier
  ) returning * into r;
  return jsonb_build_object('created',true,'round_id',r.id,'round_number',r.round_number,
    'daily_round_number',r.daily_round_number,'phase',r.phase,'started_at',r.started_at,
    'betting_closes_at',r.betting_closes_at,'flight_started_at',r.flight_started_at,
    'crashed_at',r.crashed_at,'result_ends_at',r.result_ends_at,
    'result_locked_at',r.result_locked_at,'criteria_version',r.criteria_version);
end $$;
revoke all on function public.talkzy_crash_rocket_start_round(numeric,numeric) from public,anon,authenticated;
grant execute on function public.talkzy_crash_rocket_start_round(numeric,numeric) to service_role;

-- Idempotent one-second audit sampler. The caller supplies only the observed
-- multiplier; phase, totals and crash result are read from the locked round.
create or replace function public.talkzy_crash_rocket_record_second(
  p_round_id uuid,
  p_multiplier numeric
) returns jsonb
language plpgsql
set search_path=''
as $$
declare
  r public.talkzy_crash_rocket_rounds;
  v_now timestamptz:=clock_timestamp();
  v_phase text;
  v_elapsed numeric(12,3);
  v_total bigint;
  v_users integer;
begin
  if coalesce(auth.jwt()->>'role','') <> 'service_role' then
    raise exception 'SERVICE_ROLE_REQUIRED' using errcode='42501';
  end if;
  select * into r from public.talkzy_crash_rocket_rounds where id=p_round_id for update;
  if not found then raise exception 'ROUND_NOT_FOUND'; end if;
  if p_multiplier is not null and (p_multiplier < 1 or p_multiplier > 100000) then
    raise exception 'INVALID_MULTIPLIER';
  end if;
  v_phase:=case when v_now<r.betting_closes_at then 'betting'
    when v_now<r.crashed_at then 'flying'
    when v_now<r.result_ends_at-interval '3 seconds' then 'crashing'
    when v_now<r.result_ends_at then 'result' else 'completed' end;
  v_elapsed:=greatest(0,extract(epoch from (v_now-r.started_at)));
  select coalesce(sum(amount),0)::bigint,count(distinct user_id)::integer
    into v_total,v_users from public.talkzy_crash_rocket_bets where round_id=r.id;
  insert into public.talkzy_crash_rocket_second_log(
    round_id,second_at,elapsed_seconds,phase,multiplier,total_bet,active_bettors,crash_multiplier
  ) values (
    r.id,date_trunc('second',v_now),v_elapsed,v_phase,
    case when v_phase='betting' then 1 else p_multiplier end,
    v_total,v_users,
    case when v_phase in ('crashing','result','completed') then r.crash_multiplier else null end
  ) on conflict(round_id,second_at) do update set
    elapsed_seconds=excluded.elapsed_seconds,phase=excluded.phase,
    multiplier=excluded.multiplier,total_bet=excluded.total_bet,
    active_bettors=excluded.active_bettors,crash_multiplier=excluded.crash_multiplier;
  update public.talkzy_crash_rocket_rounds set phase=v_phase
    where id=r.id and phase<> 'completed';
  return jsonb_build_object('round_id',r.id,'phase',v_phase,'elapsed_seconds',v_elapsed,
    'total_bet',v_total,'active_bettors',v_users,'crash_multiplier',
    case when v_phase in ('crashing','result','completed') then r.crash_multiplier else null end);
end $$;
revoke all on function public.talkzy_crash_rocket_record_second(uuid,numeric) from public,anon,authenticated;
grant execute on function public.talkzy_crash_rocket_record_second(uuid,numeric) to service_role;
