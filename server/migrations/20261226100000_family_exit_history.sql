CREATE TABLE IF NOT EXISTS public.talkzy_family_exit_history (
  id bigserial PRIMARY KEY,
  family_id bigint NOT NULL REFERENCES public.talkzy_families(family_id) ON DELETE CASCADE,
  member_user_id text NOT NULL,
  actor_user_id text,
  action text NOT NULL CHECK (action IN ('voluntary_exit','admin_removed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS talkzy_family_exit_history_family_created_idx
  ON public.talkzy_family_exit_history(family_id, created_at DESC);
