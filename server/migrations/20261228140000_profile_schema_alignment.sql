-- Keep the profile schema aligned with fields used by the mobile profile API.
-- Additive only: existing profile values and IDs are preserved.
ALTER TABLE public.talkzy_profiles
  ADD COLUMN IF NOT EXISTS background_url TEXT,
  ADD COLUMN IF NOT EXISTS account_level INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS medal_count INTEGER NOT NULL DEFAULT 0;
