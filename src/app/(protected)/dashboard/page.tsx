import { cookies } from "next/headers";
import { getDashboardData } from "@/lib/actions/dashboard";
import { ensureCurrentMonth } from "@/lib/actions/months";
import { DashboardContent } from "@/components/dashboard/dashboard-content";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const workspaceId = cookieStore.get("active-workspace")?.value;
  if (!workspaceId) return null;

  await ensureCurrentMonth(workspaceId);
  const data = await getDashboardData(workspaceId);

  return <DashboardContent data={data} />;
}
