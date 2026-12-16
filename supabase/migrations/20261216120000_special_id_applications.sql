-- Special ID application chance tracking and review queue.
-- Uses the Neon-backed TALKZY profile identity; no Supabase auth dependency.
CREATE TABLE IF NOT EXISTS public.talkzy_unique_id_state (
  user_id uuid PRIMARY KEY REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  last_level_seen smallint NOT NULL DEFAULT 0 CHECK (last_level_seen BETWEEN 0 AND 8),
  application_chance boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.talkzy_unique_id_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  special_id text NOT NULL,
  id_type text NOT NULL CHECK (id_type IN ('Digit','Letter')),
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 8),
  status text NOT NULL DEFAULT 'pending_review'
    CHECK (status IN ('pending_review','approved','rejected','active','released','reclaimed')),
  reviewer_user_id uuid REFERENCES public.talkzy_profiles(id) ON DELETE SET NULL,
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

-- A pending or approved/active ID is reserved globally; released/rejected IDs can be reused.
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_unique_id_reserved_value_uidx
  ON public.talkzy_unique_id_applications (lower(special_id))
  WHERE status IN ('pending_review','approved','active');

CREATE INDEX IF NOT EXISTS talkzy_unique_id_applications_user_created_idx
  ON public.talkzy_unique_id_applications(user_id, created_at DESC);

