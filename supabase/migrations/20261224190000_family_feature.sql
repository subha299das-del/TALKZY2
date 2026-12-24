-- TALKZY Family feature (Neon PostgreSQL)
CREATE SEQUENCE IF NOT EXISTS public.talkzy_family_id_seq START WITH 150775 INCREMENT BY 1 MINVALUE 150775 NO CYCLE;
CREATE TABLE IF NOT EXISTS public.talkzy_family_permission_requests (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  reviewed_by UUID
);
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_family_one_pending_permission
 ON public.talkzy_family_permission_requests(user_id) WHERE status='pending';
CREATE TABLE IF NOT EXISTS public.talkzy_family_permissions (
  user_id UUID PRIMARY KEY REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  granted BOOLEAN NOT NULL DEFAULT false,
  granted_at TIMESTAMPTZ,
  granted_by UUID
);
CREATE TABLE IF NOT EXISTS public.talkzy_families (
  family_id BIGINT PRIMARY KEY DEFAULT nextval('public.talkzy_family_id_seq'),
  name VARCHAR(40) NOT NULL,
  tag VARCHAR(12) NOT NULL,
  dp_url TEXT,
  announcement VARCHAR(500) NOT NULL DEFAULT '',
  owner_id UUID NOT NULL REFERENCES public.talkzy_profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS talkzy_families_tag_unique ON public.talkzy_families (lower(tag));
CREATE TABLE IF NOT EXISTS public.talkzy_family_members (
  family_id BIGINT NOT NULL REFERENCES public.talkzy_families(family_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.talkzy_profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (family_id,user_id),
  UNIQUE (user_id)
);
