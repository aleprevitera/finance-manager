"use client";

import { useRouter } from "next/navigation";
import { WorkspaceContext } from "@/lib/hooks/use-workspace";
import type { Workspace, WorkspaceRole } from "@/lib/types/models";

interface WorkspaceProviderProps {
  workspace: Workspace;
  role: WorkspaceRole;
  workspaces: Workspace[];
  children: React.ReactNode;
}

export function WorkspaceProvider({
  workspace,
  role,
  workspaces,
  children,
}: WorkspaceProviderProps) {
  const router = useRouter();

  const switchWorkspace = (id: string) => {
    document.cookie = `active-workspace=${id}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    router.refresh();
  };

  return (
    <WorkspaceContext.Provider value={{ workspace, role, workspaces, switchWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}
