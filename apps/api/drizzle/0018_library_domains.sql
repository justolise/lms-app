-- 0018_library_domains.sql
-- Global platform registry: hostname -> tenant mapping, not tenant-user data.
DO $$ BEGIN
  CREATE TYPE public.library_domain_status AS ENUM ('PENDING_DNS', 'ACTIVE', 'DISABLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.library_domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  hostname VARCHAR(253) NOT NULL,
  status public.library_domain_status NOT NULL DEFAULT 'PENDING_DNS',
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT library_domains_hostname_format_check
    CHECK (hostname ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.complace\.co\.ke$')
);

CREATE UNIQUE INDEX IF NOT EXISTS library_domains_hostname_unique
  ON public.library_domains (hostname);
CREATE UNIQUE INDEX IF NOT EXISTS library_domains_tenant_unique
  ON public.library_domains (tenant_id);
CREATE INDEX IF NOT EXISTS library_domains_status_idx
  ON public.library_domains (status);

GRANT USAGE ON TYPE public.library_domain_status TO lms_app;
GRANT SELECT, INSERT, UPDATE ON TABLE public.library_domains TO lms_app;
