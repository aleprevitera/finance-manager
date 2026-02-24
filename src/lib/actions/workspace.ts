"use server";

import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import type { WorkspaceRole } from "@/lib/types/models";

export async function getActiveWorkspaceId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get("active-workspace")?.value ?? null;
}

export async function setActiveWorkspace(workspaceId: string) {
  const cookieStore = await cookies();
  cookieStore.set("active-workspace", workspaceId, {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function getWorkspacesForUser() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  // Owned workspaces
  const { data: owned } = await supabase
    .from("workspaces")
    .select("*")
    .eq("owner_id", user.id);

  // Member workspaces
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id);

  const memberIds = memberships?.map((m) => m.workspace_id) ?? [];

  let memberWorkspaces: typeof owned = [];
  if (memberIds.length > 0) {
    const { data } = await supabase
      .from("workspaces")
      .select("*")
      .in("id", memberIds);
    memberWorkspaces = data;
  }

  return [...(owned ?? []), ...(memberWorkspaces ?? [])];
}

export async function getWorkspaceRole(workspaceId: string): Promise<WorkspaceRole> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("owner_id")
    .eq("id", workspaceId)
    .single();

  if (workspace?.owner_id === user.id) return "owner";
  return "viewer";
}

export async function updateWorkspaceName(workspaceId: string, name: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspaces")
    .update({ name })
    .eq("id", workspaceId);
  if (error) throw new Error(error.message);
}
