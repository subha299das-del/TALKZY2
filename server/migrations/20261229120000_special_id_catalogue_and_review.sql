-- Special ID application state, Founder-managed catalogue, and review queue.
-- Neon/PostgreSQL migration with no Supabase runtime dependency.
CREATE TABLE IF NOT EXISTS public.talkzy_unique_id_state (
  user_id uuid PRIMARY KEY REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  last_level_seen smallint NOT NULL DEFAULT 0 CHECK (last_level_seen BETWEEN 0 AND 8),
  application_chance boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.talkzy_unique_id_catalog (
  id bigserial PRIMARY KEY,
  special_id text NOT NULL,
  id_type text NOT NULL CHECK (id_type IN ('Digit','Letter')),
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 8),
  category text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (length(special_id) BETWEEN 1 AND 12),
  CHECK ((id_type = 'Digit' AND special_id ~ '^[0-9]+$') OR
         (id_type = 'Letter' AND special_id ~ '^[A-Za-z0-9]+$' AND level >= 4))
);
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_unique_id_catalog_value_uidx
  ON public.talkzy_unique_id_catalog (lower(special_id));
CREATE INDEX IF NOT EXISTS talkzy_unique_id_catalog_filter_idx
  ON public.talkzy_unique_id_catalog (id_type, level, category, sort_order)
  WHERE active = true;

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
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_unique_id_reserved_value_uidx
  ON public.talkzy_unique_id_applications (lower(special_id))
  WHERE status IN ('pending_review','approved','active');
CREATE INDEX IF NOT EXISTS talkzy_unique_id_applications_user_created_idx
  ON public.talkzy_unique_id_applications(user_id, created_at DESC);
