"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";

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

export async function acceptInvite(token: string) {
  const supabase = await createClient();
  const admin = createAdminClient();

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Devi essere autenticato per accettare un invito");

  // Find the invite by token (using admin to bypass RLS)
  const { data: invite, error: findError } = await admin
    .from("workspace_members")
    .select("*, workspaces(name)")
    .eq("invite_token", token)
    .maybeSingle();

  if (findError) throw new Error(findError.message);
  if (!invite) throw new Error("Invito non trovato");
  if (invite.joined_at) throw new Error("Invito già accettato");

  // Accept the invite using admin client (bypasses RLS)
  const { error: updateError } = await admin
    .from("workspace_members")
    .update({
      user_id: user.id,
      joined_at: new Date().toISOString(),
    })
    .eq("id", invite.id);

  if (updateError) throw new Error(updateError.message);

  // Set active workspace cookie
  const cookieStore = await cookies();
  cookieStore.set("active-workspace", invite.workspace_id, {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  return { workspaceId: invite.workspace_id };
}
