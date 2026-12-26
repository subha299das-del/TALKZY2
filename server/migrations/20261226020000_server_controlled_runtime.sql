-- Versioned, immutable server-controlled mobile runtime releases.
CREATE SEQUENCE IF NOT EXISTS public.talkzy_app_runtime_config_version_seq;

CREATE TABLE IF NOT EXISTS public.talkzy_app_runtime_releases (
  id BIGSERIAL PRIMARY KEY,
  config_version BIGINT NOT NULL UNIQUE DEFAULT nextval('public.talkzy_app_runtime_config_version_seq'),
  status TEXT NOT NULL CHECK (status IN ('draft','published')),
  config JSONB NOT NULL,
  created_by UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  published_at TIMESTAMPTZ NULL
);
CREATE INDEX IF NOT EXISTS talkzy_app_runtime_releases_status_version_idx
  ON public.talkzy_app_runtime_releases(status, config_version DESC);

CREATE TABLE IF NOT EXISTS public.talkzy_app_runtime_state (
  singleton BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (singleton = TRUE),
  published_release_id BIGINT NULL REFERENCES public.talkzy_app_runtime_releases(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
INSERT INTO public.talkzy_app_runtime_state(singleton, published_release_id)
VALUES(TRUE, NULL) ON CONFLICT(singleton) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.talkzy_app_runtime_audit (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID NULL,
  action TEXT NOT NULL CHECK (action IN ('publish','rollback')),
  release_id BIGINT NOT NULL REFERENCES public.talkzy_app_runtime_releases(id),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX IF NOT EXISTS talkzy_app_runtime_audit_created_idx
  ON public.talkzy_app_runtime_audit(created_at DESC);
