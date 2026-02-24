"use server";

import { createClient } from "@/lib/supabase/server";
import type { MonthlySummary } from "@/lib/types/models";

export async function getExportData(
  workspaceId: string,
  fromYear: number,
  fromMonth: number,
  toYear: number,
  toMonth: number
): Promise<MonthlySummary[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("monthly_summaries")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("year")
    .order("month");

  if (error) throw new Error(error.message);

  // Filter by range
  return ((data ?? []) as MonthlySummary[]).filter((s) => {
    const val = s.year * 100 + s.month;
    const from = fromYear * 100 + fromMonth;
    const to = toYear * 100 + toMonth;
    return val >= from && val <= to;
  });
}
