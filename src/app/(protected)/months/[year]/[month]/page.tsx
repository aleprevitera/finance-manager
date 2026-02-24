import { cookies } from "next/headers";
import { getMonthByDate, getMonth } from "@/lib/actions/months";
import { getVenues } from "@/lib/actions/venues";
import { getAnnualExpenses } from "@/lib/actions/expenses";
import { getWorkspaceRole } from "@/lib/actions/workspace";
import { MonthDetail } from "@/components/months/month-detail";

interface MonthPageProps {
  params: Promise<{ year: string; month: string }>;
}

export default async function MonthPage({ params }: MonthPageProps) {
  const { year, month } = await params;
  const cookieStore = await cookies();
  const workspaceId = cookieStore.get("active-workspace")?.value;
  if (!workspaceId) return null;

  const yearNum = parseInt(year, 10);
  const monthNum = parseInt(month, 10);

  if (isNaN(yearNum) || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Parametri non validi.
      </div>
    );
  }

  const monthRecord = await getMonthByDate(workspaceId, yearNum, monthNum);
  if (!monthRecord) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Mese non trovato. Torna alla{" "}
        <a href="/months" className="underline">
          lista mesi
        </a>{" "}
        per crearne uno nuovo.
      </div>
    );
  }

  const [monthWithDetails, venues, annualExpenses, role] = await Promise.all([
    getMonth(monthRecord.id),
    getVenues(workspaceId),
    getAnnualExpenses(workspaceId),
    getWorkspaceRole(workspaceId),
  ]);

  if (!monthWithDetails) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Errore nel caricamento del mese.
      </div>
    );
  }

  return (
    <MonthDetail
      monthWithDetails={monthWithDetails}
      venues={venues}
      annualExpenses={annualExpenses}
      isOwner={role === "owner"}
    />
  );
}
