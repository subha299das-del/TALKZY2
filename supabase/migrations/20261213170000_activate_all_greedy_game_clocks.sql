-- Trusted backend clock entry point for the 3 Patti automatic round engine.
-- The backend invokes this wrapper using its private Neon database connection.
create or replace function public.talkzy_three_patti_cron_tick()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
begin
  perform pg_catalog.set_config('request.jwt.claims', '{"role":"service_role"}', true);
  return public.talkzy_three_patti_advance(null);
end;
$function$;

revoke all on function public.talkzy_three_patti_cron_tick() from public, anon, authenticated, service_role;
