-- ============================================================
-- Finance Manager - Database Schema
-- ============================================================

-- Extension needed for exclusion constraint on venue_rates
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================
-- WORKSPACES
-- ============================================================
CREATE TABLE public.workspaces (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- WORKSPACE MEMBERS
-- ============================================================
CREATE TABLE public.workspace_members (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  email text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  role text DEFAULT 'viewer' CHECK (role = 'viewer') NOT NULL,
  invited_at timestamptz DEFAULT now() NOT NULL,
  joined_at timestamptz,
  invite_token text UNIQUE DEFAULT gen_random_uuid()::text,
  UNIQUE(workspace_id, email)
);

-- ============================================================
-- VENUES
-- ============================================================
CREATE TABLE public.venues (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  archived boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- VENUE SERVICES (prestazioni per sede)
-- ============================================================
CREATE TABLE public.venue_services (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  venue_id uuid REFERENCES public.venues(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  archived boolean DEFAULT false NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- SERVICE RATES (storico tariffe per prestazione)
-- ============================================================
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

-- ============================================================
-- MONTHS
-- ============================================================
CREATE TABLE public.months (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  year integer NOT NULL CHECK (year >= 2020 AND year <= 2100),
  month integer NOT NULL CHECK (month >= 1 AND month <= 12),
  fun_budget numeric(10,2) DEFAULT 0 NOT NULL,
  bank_transfer numeric(10,2) DEFAULT 0 NOT NULL,
  notes text,
  created_at timestamptz DEFAULT now() NOT NULL,
  UNIQUE(workspace_id, year, month)
);

-- ============================================================
-- INCOME ENTRIES
-- ============================================================
CREATE TABLE public.income_entries (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  month_id uuid REFERENCES public.months(id) ON DELETE CASCADE NOT NULL,
  venue_id uuid REFERENCES public.venues(id) ON DELETE RESTRICT NOT NULL,
  service_id uuid REFERENCES public.venue_services(id) ON DELETE RESTRICT NOT NULL,
  service_name text NOT NULL,
  num_visits integer NOT NULL CHECK (num_visits >= 0),
  applied_rate numeric(10,2) NOT NULL CHECK (applied_rate >= 0),
  subtotal numeric(10,2) GENERATED ALWAYS AS (num_visits * applied_rate) STORED,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- FIXED EXPENSES
-- ============================================================
CREATE TABLE public.fixed_expenses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  month_id uuid REFERENCES public.months(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- ANNUAL EXPENSES
-- ============================================================
CREATE TABLE public.annual_expenses (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  amount numeric(10,2) NOT NULL CHECK (amount >= 0),
  monthly_quota numeric(10,2) GENERATED ALWAYS AS (ROUND(amount / 12, 2)) STORED,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- EXPENSE TEMPLATES
-- ============================================================
CREATE TABLE public.expense_templates (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  workspace_id uuid REFERENCES public.workspaces(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  default_amount numeric(10,2) NOT NULL CHECK (default_amount >= 0),
  created_at timestamptz DEFAULT now() NOT NULL
);

-- ============================================================
-- RLS HELPER FUNCTIONS (after tables exist)
-- ============================================================
CREATE OR REPLACE FUNCTION public.user_is_workspace_owner(ws_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = ws_id AND owner_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.user_has_workspace_access(ws_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspaces
    WHERE id = ws_id AND owner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.workspace_members
    WHERE workspace_id = ws_id AND user_id = auth.uid()
  );
$$;

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

-- Workspaces
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.workspaces
  FOR ALL USING (owner_id = auth.uid());

CREATE POLICY "Members can view" ON public.workspaces
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_members
      WHERE workspace_id = id AND user_id = auth.uid()
    )
  );

-- Workspace Members
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner manages members" ON public.workspace_members
  FOR ALL USING (public.user_is_workspace_owner(workspace_id));

CREATE POLICY "Members see own membership" ON public.workspace_members
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Invited user can claim invite" ON public.workspace_members
  FOR UPDATE USING (
    email = (auth.jwt() ->> 'email')
    AND user_id IS NULL
  ) WITH CHECK (
    user_id = auth.uid()
  );

CREATE POLICY "Authenticated can read by invite token" ON public.workspace_members
  FOR SELECT USING (
    invite_token IS NOT NULL
    AND auth.uid() IS NOT NULL
  );

-- Venues
ALTER TABLE public.venues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.venues
  FOR ALL USING (public.user_is_workspace_owner(workspace_id));

CREATE POLICY "Members can view" ON public.venues
  FOR SELECT USING (public.user_has_workspace_access(workspace_id));

-- Venue Services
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

-- Service Rates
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

-- Months
ALTER TABLE public.months ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.months
  FOR ALL USING (public.user_is_workspace_owner(workspace_id));

CREATE POLICY "Members can view" ON public.months
  FOR SELECT USING (public.user_has_workspace_access(workspace_id));

-- Income Entries
ALTER TABLE public.income_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access via month workspace" ON public.income_entries
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.months m
      WHERE m.id = month_id
      AND public.user_is_workspace_owner(m.workspace_id)
    )
  );

CREATE POLICY "Members view via month" ON public.income_entries
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.months m
      WHERE m.id = month_id
      AND public.user_has_workspace_access(m.workspace_id)
    )
  );

-- Fixed Expenses
ALTER TABLE public.fixed_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access via month workspace" ON public.fixed_expenses
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.months m
      WHERE m.id = month_id
      AND public.user_is_workspace_owner(m.workspace_id)
    )
  );

CREATE POLICY "Members view via month" ON public.fixed_expenses
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.months m
      WHERE m.id = month_id
      AND public.user_has_workspace_access(m.workspace_id)
    )
  );

-- Annual Expenses
ALTER TABLE public.annual_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.annual_expenses
  FOR ALL USING (public.user_is_workspace_owner(workspace_id));

CREATE POLICY "Members can view" ON public.annual_expenses
  FOR SELECT USING (public.user_has_workspace_access(workspace_id));

-- Expense Templates
ALTER TABLE public.expense_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access" ON public.expense_templates
  FOR ALL USING (public.user_is_workspace_owner(workspace_id));

CREATE POLICY "Members can view" ON public.expense_templates
  FOR SELECT USING (public.user_has_workspace_access(workspace_id));

-- ============================================================
-- VIEW: Monthly Summaries
-- ============================================================
CREATE OR REPLACE VIEW public.monthly_summaries AS
SELECT
  m.id AS month_id,
  m.workspace_id,
  m.year,
  m.month,
  COALESCE(inc.total_income, 0) AS gross_income,
  ROUND(COALESCE(inc.total_income, 0) * 0.25, 2) AS tax_amount,
  COALESCE(fe.total_fixed, 0) AS total_fixed_expenses,
  COALESCE(ae.total_quota, 0) AS total_annual_quota,
  m.fun_budget,
  m.bank_transfer,
  ROUND(
    COALESCE(inc.total_income, 0)
    - COALESCE(inc.total_income, 0) * 0.25
    - COALESCE(fe.total_fixed, 0)
    - COALESCE(ae.total_quota, 0)
    - m.fun_budget
    - m.bank_transfer
  , 2) AS net_available
FROM public.months m
LEFT JOIN (
  SELECT month_id, SUM(subtotal) AS total_income
  FROM public.income_entries
  GROUP BY month_id
) inc ON inc.month_id = m.id
LEFT JOIN (
  SELECT month_id, SUM(amount) AS total_fixed
  FROM public.fixed_expenses
  GROUP BY month_id
) fe ON fe.month_id = m.id
LEFT JOIN (
  SELECT workspace_id, SUM(monthly_quota) AS total_quota
  FROM public.annual_expenses
  GROUP BY workspace_id
) ae ON ae.workspace_id = m.workspace_id;
