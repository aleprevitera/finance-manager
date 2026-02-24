"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function getMembers(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("invited_at", { ascending: false });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function inviteMember(workspaceId: string, email: string) {
  const supabase = await createClient();

  // Check if already invited
  const { data: existing } = await supabase
    .from("workspace_members")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("email", email)
    .maybeSingle();

  if (existing) throw new Error("Questo utente è già stato invitato");

  const { data, error } = await supabase
    .from("workspace_members")
    .insert({ workspace_id: workspaceId, email })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/settings/members");
  return data;
}

export async function removeMember(memberId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("id", memberId);

  if (error) throw new Error(error.message);
  revalidatePath("/settings/members");
}
