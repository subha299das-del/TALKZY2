-- Trigger handlers are not public RPC endpoints.
-- PostgreSQL executes trigger functions through the owning trigger without granting
-- client roles direct EXECUTE permission on the trigger function itself.
revoke execute on function public.talkzy_create_gift_banner_event()
  from public, anon, authenticated;
revoke execute on function public.talkzy_profile_default_effect_preferences()
  from public, anon, authenticated;
