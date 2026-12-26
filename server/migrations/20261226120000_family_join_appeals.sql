CREATE TABLE IF NOT EXISTS public.talkzy_family_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id bigint NOT NULL REFERENCES public.talkzy_families(family_id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  UNIQUE (family_id,user_id)
);
CREATE INDEX IF NOT EXISTS talkzy_family_join_requests_family_status_idx
 ON public.talkzy_family_join_requests(family_id,status,created_at);
CREATE INDEX IF NOT EXISTS talkzy_family_join_requests_user_created_idx
 ON public.talkzy_family_join_requests(user_id,created_at DESC);