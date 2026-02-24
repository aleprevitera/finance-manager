"use client";

import { createContext, useContext } from "react";
import type { Workspace, WorkspaceRole } from "@/lib/types/models";

interface WorkspaceContextValue {
  workspace: Workspace;
  role: WorkspaceRole;
  workspaces: Workspace[];
  switchWorkspace: (id: string) => void;
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}

export function useRole() {
  const { role } = useWorkspace();
  return role;
}

export function useIsOwner() {
  return useRole() === "owner";
}
