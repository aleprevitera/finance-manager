import { cookies } from "next/headers";
import { getMonths } from "@/lib/actions/months";
import { MonthsList } from "@/components/months/months-list";

export default async function MonthsPage() {
  const cookieStore = await cookies();
  const workspaceId = cookieStore.get("active-workspace")?.value;
  if (!workspaceId) return null;

  const months = await getMonths(workspaceId);

  return <MonthsList months={months} workspaceId={workspaceId} />;
}
