"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

// ---- Fixed Expenses ----

export async function addFixedExpense(monthId: string, name: string, amount: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("fixed_expenses")
    .insert({ month_id: monthId, name, amount })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/months");
  return data;
}

export async function updateFixedExpense(
  expenseId: string,
  updates: { name?: string; amount?: number }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("fixed_expenses")
    .update(updates)
    .eq("id", expenseId);

  if (error) throw new Error(error.message);
  revalidatePath("/months");
}

export async function deleteFixedExpense(expenseId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("fixed_expenses")
    .delete()
    .eq("id", expenseId);

  if (error) throw new Error(error.message);
  revalidatePath("/months");
}

// ---- Annual Expenses ----

export async function getAnnualExpenses(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("annual_expenses")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("name");

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addAnnualExpense(workspaceId: string, name: string, amount: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("annual_expenses")
    .insert({ workspace_id: workspaceId, name, amount })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  return data;
}

export async function updateAnnualExpense(
  expenseId: string,
  updates: { name?: string; amount?: number }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("annual_expenses")
    .update(updates)
    .eq("id", expenseId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function deleteAnnualExpense(expenseId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("annual_expenses")
    .delete()
    .eq("id", expenseId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

// ---- Expense Templates ----

export async function getExpenseTemplates(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expense_templates")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("name");

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function addExpenseTemplate(workspaceId: string, name: string, defaultAmount: number) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expense_templates")
    .insert({ workspace_id: workspaceId, name, default_amount: defaultAmount })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  return data;
}

export async function updateExpenseTemplate(
  templateId: string,
  updates: { name?: string; default_amount?: number }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("expense_templates")
    .update(updates)
    .eq("id", templateId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function deleteExpenseTemplate(templateId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("expense_templates")
    .delete()
    .eq("id", templateId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}
