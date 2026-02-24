-- ============================================================
-- Migration 003: Venue Fixed Monthly Rates + service_id nullable
-- ============================================================

-- 1) Make income_entries.service_id nullable (for fixed monthly entries)
ALTER TABLE public.income_entries
  ALTER COLUMN service_id DROP NOT NULL;

-- 2) Create venue_fixed_rates table (temporal, like service_rates)
CREATE TABLE public.venue_fixed_rates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  venue_id uuid REFERENCES public.venues(id) ON DELETE CASCADE NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  effective_from date NOT NULL,
  effective_to date,
  created_at timestamptz DEFAULT now() NOT NULL,
  CONSTRAINT valid_date_range CHECK (effective_to IS NULL OR effective_to >= effective_from),
  EXCLUDE USING gist (
    venue_id WITH =,
    daterange(effective_from, effective_to, '[]') WITH &&
  )
);

-- 3) RLS for venue_fixed_rates
ALTER TABLE public.venue_fixed_rates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.venue_fixed_rates
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      WHERE v.id = venue_id
      AND public.user_is_workspace_owner(v.workspace_id)
    )
  );

CREATE POLICY "Members can view" ON public.venue_fixed_rates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.venues v
      WHERE v.id = venue_id
      AND public.user_has_workspace_access(v.workspace_id)
    )
  );
