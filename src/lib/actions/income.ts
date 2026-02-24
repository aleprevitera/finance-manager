"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function addIncomeEntry(
  monthId: string,
  venueId: string,
  serviceId: string | null,
  serviceName: string,
  numVisits: number,
  appliedRate: number
) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("income_entries")
    .insert({
      month_id: monthId,
      venue_id: venueId,
      service_id: serviceId,
      service_name: serviceName,
      num_visits: numVisits,
      applied_rate: appliedRate,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/months");
  return data;
}

export async function updateIncomeEntry(
  entryId: string,
  updates: {
    num_visits?: number;
    applied_rate?: number;
    service_id?: string | null;
    service_name?: string;
  }
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("income_entries")
    .update(updates)
    .eq("id", entryId);

  if (error) throw new Error(error.message);
  revalidatePath("/months");
}

export async function deleteIncomeEntry(entryId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("income_entries")
    .delete()
    .eq("id", entryId);

  if (error) throw new Error(error.message);
  revalidatePath("/months");
}
