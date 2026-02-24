import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { WorkspaceProvider } from "@/components/layout/workspace-provider";
import { getUser } from "@/lib/actions/auth";
import { getWorkspacesForUser, getWorkspaceRole } from "@/lib/actions/workspace";
import { Separator } from "@/components/ui/separator";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  if (!user) redirect("/");

  const workspaces = await getWorkspacesForUser();
  if (workspaces.length === 0) redirect("/");

  const cookieStore = await cookies();
  const activeId = cookieStore.get("active-workspace")?.value;
  const workspace =
    workspaces.find((w) => w.id === activeId) ?? workspaces[0];

  const role = await getWorkspaceRole(workspace.id);

  return (
    <TooltipProvider>
      <WorkspaceProvider
        workspace={workspace}
        role={role}
        workspaces={workspaces}
      >
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset>
            <header className="flex h-14 items-center gap-2 border-b px-4">
              <SidebarTrigger />
              <Separator orientation="vertical" className="h-6" />
              <h1 className="text-sm font-semibold">Finance Manager</h1>
            </header>
            <main className="flex-1 overflow-auto p-4 md:p-6">
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </WorkspaceProvider>
    </TooltipProvider>
  );
}
