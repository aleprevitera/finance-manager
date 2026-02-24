"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { MonthWithDetails, MonthlySummary } from "@/lib/types/models";
import { getActiveFixedRateVenues } from "@/lib/actions/venues";

export async function getMonths(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("months")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("year", { ascending: false })
    .order("month", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getMonth(monthId: string): Promise<MonthWithDetails | null> {
  const supabase = await createClient();

  const { data: month, error } = await supabase
    .from("months")
    .select("*")
    .eq("id", monthId)
    .single();

  if (error || !month) return null;

  const { data: incomeEntries } = await supabase
    .from("income_entries")
    .select("*, venue:venues(*)")
    .eq("month_id", monthId);

  const { data: fixedExpenses } = await supabase
    .from("fixed_expenses")
    .select("*")
    .eq("month_id", monthId)
    .order("name");

  return {
    ...month,
    income_entries: (incomeEntries ?? []) as MonthWithDetails["income_entries"],
    fixed_expenses: fixedExpenses ?? [],
  };
}

export async function getMonthByDate(workspaceId: string, year: number, month: number) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("months")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("year", year)
    .eq("month", month)
    .maybeSingle();

  return data;
}

export async function createMonth(workspaceId: string, year: number, month: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("months")
    .insert({ workspace_id: workspaceId, year, month })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Populate from expense templates
  const { data: templates } = await supabase
    .from("expense_templates")
    .select("name, default_amount")
    .eq("workspace_id", workspaceId);

  if (templates && templates.length > 0) {
    await supabase.from("fixed_expenses").insert(
      templates.map((t) => ({
        month_id: data.id,
        name: t.name,
        amount: t.default_amount,
      }))
    );
  }

  // Populate fixed income entries from active venue fixed rates
  try {
    const fixedRateVenues = await getActiveFixedRateVenues(workspaceId);
    if (fixedRateVenues.length > 0) {
      await supabase.from("income_entries").insert(
        fixedRateVenues.map((v) => ({
          month_id: data.id,
          venue_id: v.venue_id,
          service_id: null,
          service_name: "Fisso mensile",
          num_visits: 1,
          applied_rate: v.amount,
        }))
      );
    }
  } catch {
    // Non-fatal: fixed rate venues might not exist yet
  }

  revalidatePath("/months");
  return data;
}

export async function updateMonth(
  monthId: string,
  updates: { fun_budget?: number; bank_transfer?: number; notes?: string }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("months")
    .update(updates)
    .eq("id", monthId);

  if (error) throw new Error(error.message);
  revalidatePath("/months");
}

export async function cloneMonth(sourceMonthId: string, targetYear: number, targetMonth: number) {
  const supabase = await createClient();

  // Get source month with details
  const source = await getMonth(sourceMonthId);
  if (!source) throw new Error("Mese sorgente non trovato");

  // Create new month
  const { data: newMonth, error } = await supabase
    .from("months")
    .insert({
      workspace_id: source.workspace_id,
      year: targetYear,
      month: targetMonth,
      fun_budget: source.fun_budget,
      bank_transfer: source.bank_transfer,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  // Clone income entries
  if (source.income_entries.length > 0) {
    await supabase.from("income_entries").insert(
      source.income_entries.map((e) => ({
        month_id: newMonth.id,
        venue_id: e.venue_id,
        service_id: e.service_id ?? null,
        service_name: e.service_name,
        num_visits: e.num_visits,
        applied_rate: e.applied_rate,
      }))
    );
  }

  // Clone fixed expenses
  if (source.fixed_expenses.length > 0) {
    await supabase.from("fixed_expenses").insert(
      source.fixed_expenses.map((e) => ({
        month_id: newMonth.id,
        name: e.name,
        amount: e.amount,
      }))
    );
  }

  revalidatePath("/months");
  return newMonth;
}

export async function deleteMonth(monthId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("months")
    .delete()
    .eq("id", monthId);

  if (error) throw new Error(error.message);
  revalidatePath("/months");
}

export async function ensureCurrentMonth(workspaceId: string) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const existing = await getMonthByDate(workspaceId, year, month);
  if (existing) return existing;

  return createMonth(workspaceId, year, month);
}

export async function getMonthlySummaries(workspaceId: string): Promise<MonthlySummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("monthly_summaries")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("year", { ascending: false })
    .order("month", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as MonthlySummary[];
}
