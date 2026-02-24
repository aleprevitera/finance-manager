"use server";

import { createClient } from "@/lib/supabase/server";
import type { MonthlySummary } from "@/lib/types/models";

export async function getDashboardData(workspaceId: string) {
  const supabase = await createClient();

  // Get all monthly summaries
  const { data: summaries } = await supabase
    .from("monthly_summaries")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("year")
    .order("month");

  // Get current month summary
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const currentSummary = (summaries ?? []).find(
    (s: MonthlySummary) => s.year === currentYear && s.month === currentMonth
  );

  // Get expense breakdown for current month
  const { data: currentMonthRecord } = await supabase
    .from("months")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("year", currentYear)
    .eq("month", currentMonth)
    .maybeSingle();

  let expenseBreakdown: { name: string; amount: number }[] = [];
  if (currentMonthRecord) {
    const { data: expenses } = await supabase
      .from("fixed_expenses")
      .select("name, amount")
      .eq("month_id", currentMonthRecord.id);
    expenseBreakdown = expenses ?? [];
  }

  // Annual expenses for pie chart
  const { data: annualExpenses } = await supabase
    .from("annual_expenses")
    .select("name, monthly_quota")
    .eq("workspace_id", workspaceId);

  return {
    summaries: (summaries ?? []) as MonthlySummary[],
    currentSummary: currentSummary as MonthlySummary | undefined,
    expenseBreakdown,
    annualExpenses: annualExpenses ?? [],
  };
}
