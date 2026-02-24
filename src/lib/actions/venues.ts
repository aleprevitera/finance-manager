"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { VenueWithServices } from "@/lib/types/models";

export async function getVenues(workspaceId: string): Promise<VenueWithServices[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venues")
    .select("*, venue_services(*, service_rates(*))")
    .eq("workspace_id", workspaceId)
    .eq("archived", false)
    .order("name");

  if (error) throw new Error(error.message);
  return (data ?? []) as VenueWithServices[];
}

export async function getAllVenues(workspaceId: string): Promise<VenueWithServices[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venues")
    .select("*, venue_services(*, service_rates(*))")
    .eq("workspace_id", workspaceId)
    .order("name");

  if (error) throw new Error(error.message);
  return (data ?? []) as VenueWithServices[];
}

export async function createVenue(workspaceId: string, name: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venues")
    .insert({ workspace_id: workspaceId, name })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  return data;
}

export async function updateVenue(venueId: string, name: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("venues")
    .update({ name })
    .eq("id", venueId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function archiveVenue(venueId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("venues")
    .update({ archived: true })
    .eq("id", venueId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

// --- Service (Prestazione) actions ---

export async function addService(venueId: string, name: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("venue_services")
    .insert({ venue_id: venueId, name })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
  return data;
}

export async function updateService(serviceId: string, name: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("venue_services")
    .update({ name })
    .eq("id", serviceId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function archiveService(serviceId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("venue_services")
    .update({ archived: true })
    .eq("id", serviceId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

// --- Service Rate actions ---

export async function addServiceRate(
  serviceId: string,
  rate: number,
  effectiveFrom: string,
  effectiveTo?: string
) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("service_rates")
    .insert({
      service_id: serviceId,
      rate,
      effective_from: effectiveFrom,
      effective_to: effectiveTo ?? null,
    });

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function getCurrentServiceRate(serviceId: string): Promise<number | null> {
  const supabase = await createClient();
  const today = new Date().toISOString().split("T")[0];

  const { data } = await supabase
    .from("service_rates")
    .select("rate")
    .eq("service_id", serviceId)
    .lte("effective_from", today)
    .or(`effective_to.is.null,effective_to.gte.${today}`)
    .order("effective_from", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data?.rate ?? null;
}
