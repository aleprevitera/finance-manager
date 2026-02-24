import { cookies } from "next/headers";
import { getMembers } from "@/lib/actions/members";
import { getWorkspaceRole } from "@/lib/actions/workspace";
import { MembersList } from "@/components/settings/members-list";

export default async function MembersPage() {
  const cookieStore = await cookies();
  const workspaceId = cookieStore.get("active-workspace")?.value;
  if (!workspaceId) return null;

  const [members, role] = await Promise.all([
    getMembers(workspaceId),
    getWorkspaceRole(workspaceId),
  ]);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Membri</h2>
      <MembersList
        members={members}
        workspaceId={workspaceId}
        isOwner={role === "owner"}
      />
    </div>
  );
}
