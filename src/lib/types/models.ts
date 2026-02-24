import type { Database } from "./database";

type Tables = Database["public"]["Tables"];

export type Workspace = Tables["workspaces"]["Row"];
export type WorkspaceMember = Tables["workspace_members"]["Row"];
export type Venue = Tables["venues"]["Row"];
export type VenueService = Tables["venue_services"]["Row"];
export type ServiceRate = Tables["service_rates"]["Row"];
export type VenueFixedRate = Tables["venue_fixed_rates"]["Row"];
export type Month = Tables["months"]["Row"];
export type IncomeEntry = Tables["income_entries"]["Row"];
export type FixedExpense = Tables["fixed_expenses"]["Row"];
export type AnnualExpense = Tables["annual_expenses"]["Row"];
export type ExpenseTemplate = Tables["expense_templates"]["Row"];
export type MonthlySummary = Database["public"]["Views"]["monthly_summaries"]["Row"];

export type ServiceWithRates = VenueService & {
  service_rates: ServiceRate[];
};

export type VenueWithServices = Venue & {
  venue_services: ServiceWithRates[];
  venue_fixed_rates: VenueFixedRate[];
};

export type MonthWithDetails = Month & {
  income_entries: (IncomeEntry & { venue: Venue })[];
  fixed_expenses: FixedExpense[];
};

export type WorkspaceRole = "owner" | "viewer";
