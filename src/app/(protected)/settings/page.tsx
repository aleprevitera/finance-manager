import { cookies } from "next/headers";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getVenues } from "@/lib/actions/venues";
import { getExpenseTemplates, getAnnualExpenses } from "@/lib/actions/expenses";
import { VenuesSettings } from "@/components/settings/venues-settings";
import { TemplatesSettings } from "@/components/settings/templates-settings";
import { AnnualExpensesSettings } from "@/components/settings/annual-expenses-settings";

export default async function SettingsPage() {
  const cookieStore = await cookies();
  const workspaceId = cookieStore.get("active-workspace")?.value;
  if (!workspaceId) return null;

  const [venues, templates, annualExpenses] = await Promise.all([
    getVenues(workspaceId),
    getExpenseTemplates(workspaceId),
    getAnnualExpenses(workspaceId),
  ]);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Impostazioni</h2>

      <Tabs defaultValue="venues" className="w-full">
        <TabsList>
          <TabsTrigger value="venues">Sedi</TabsTrigger>
          <TabsTrigger value="templates">Template Spese</TabsTrigger>
          <TabsTrigger value="annual">Spese Annuali</TabsTrigger>
        </TabsList>

        <TabsContent value="venues" className="mt-4">
          <VenuesSettings venues={venues} workspaceId={workspaceId} />
        </TabsContent>

        <TabsContent value="templates" className="mt-4">
          <TemplatesSettings templates={templates} workspaceId={workspaceId} />
        </TabsContent>

        <TabsContent value="annual" className="mt-4">
          <AnnualExpensesSettings
            annualExpenses={annualExpenses}
            workspaceId={workspaceId}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
