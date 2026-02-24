-- ============================================================
-- Migration 002: Replace venue_rates with venue_services + service_rates
-- Run this ONLY if you already applied the original migration.sql
-- If starting fresh, just run migration.sql (already updated).
-- ============================================================

-- 1. Drop old policies and table
DROP POLICY IF EXISTS "Access via venue workspace" ON public.venue_rates;
DROP POLICY IF EXISTS "Members view via venue" ON public.venue_rates;
DROP TABLE IF EXISTS public.venue_rates;

-- 2. Create venue_services
CREATE TABLE public.venue_services (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  venue_id uuid REFERENCES public.venues(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  archived boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE public.venue_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.venue_services
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      WHERE v.id = venue_id
      AND public.user_is_workspace_owner(v.workspace_id)
    )
  );

CREATE POLICY "Members can view" ON public.venue_services
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      WHERE v.id = venue_id
      AND public.user_has_workspace_access(v.workspace_id)
    )
  );

-- 3. Create service_rates
CREATE TABLE public.service_rates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  service_id uuid REFERENCES public.venue_services(id) ON DELETE CASCADE NOT NULL,
  rate numeric(10,2) NOT NULL CHECK (rate >= 0),
  effective_from date NOT NULL,
  effective_to date,
  created_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT valid_date_range CHECK (effective_to IS NULL OR effective_to >= effective_from),
  EXCLUDE USING gist (
    service_id WITH =,
    daterange(effective_from, effective_to, '[]') WITH &&
  )
);

ALTER TABLE public.service_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access via service workspace" ON public.service_rates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.venue_services vs
      JOIN public.venues v ON v.id = vs.venue_id
      WHERE vs.id = service_id
      AND public.user_is_workspace_owner(v.workspace_id)
    )
  );

CREATE POLICY "Members view via service" ON public.service_rates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.venue_services vs
      JOIN public.venues v ON v.id = vs.venue_id
      WHERE vs.id = service_id
      AND public.user_has_workspace_access(v.workspace_id)
    )
  );

-- 4. Add service columns to income_entries
ALTER TABLE public.income_entries
  ADD COLUMN service_id uuid REFERENCES public.venue_services(id) ON DELETE RESTRICT,
  ADD COLUMN service_name text;

-- If you have existing data, you'll need to populate these columns before making them NOT NULL:
-- UPDATE public.income_entries SET service_id = '...', service_name = '...' WHERE service_id IS NULL;

-- Then make them NOT NULL:
-- ALTER TABLE public.income_entries ALTER COLUMN service_id SET NOT NULL;
-- ALTER TABLE public.income_entries ALTER COLUMN service_name SET NOT NULL;
