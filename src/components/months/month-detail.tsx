"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TableFooter,
} from "@/components/ui/table";

import { addIncomeEntry, updateIncomeEntry, deleteIncomeEntry } from "@/lib/actions/income";
import { addFixedExpense, updateFixedExpense, deleteFixedExpense } from "@/lib/actions/expenses";
import { updateMonth } from "@/lib/actions/months";
import { formatCurrency, formatMonthYear } from "@/lib/utils/format";
import {
  calculateMonthlySummary,
  calculateSubtotal,
} from "@/lib/utils/calculations";

import type {
  MonthWithDetails,
  VenueWithServices,
  AnnualExpense,
  IncomeEntry,
  FixedExpense,
  Venue,
  ServiceWithRates,
} from "@/lib/types/models";

interface MonthDetailProps {
  monthWithDetails: MonthWithDetails;
  venues: VenueWithServices[];
  annualExpenses: AnnualExpense[];
  isOwner: boolean;
}

function findCurrentRate(service: ServiceWithRates): number {
  const today = new Date().toISOString().split("T")[0];
  const rate = service.service_rates.find(
    (r) => r.effective_from <= today && (!r.effective_to || r.effective_to >= today)
  );
  return rate?.rate ?? 0;
}

export function MonthDetail({
  monthWithDetails,
  venues,
  annualExpenses,
  isOwner,
}: MonthDetailProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);

  // Local state for editable fields
  const [funBudget, setFunBudget] = useState(monthWithDetails.fun_budget);
  const [bankTransfer, setBankTransfer] = useState(monthWithDetails.bank_transfer);
  const [notes, setNotes] = useState(monthWithDetails.notes ?? "");

  // Compute subtotals for income entries (subtotal is generated column)
  const incomeSubtotals = useMemo(
    () =>
      monthWithDetails.income_entries.map((e) => ({
        ...e,
        subtotal: calculateSubtotal(e.num_visits, e.applied_rate),
      })),
    [monthWithDetails.income_entries]
  );

  // Summary calculation
  const summary = useMemo(
    () =>
      calculateMonthlySummary(
        incomeSubtotals,
        monthWithDetails.fixed_expenses,
        annualExpenses,
        funBudget,
        bankTransfer
      ),
    [incomeSubtotals, monthWithDetails.fixed_expenses, annualExpenses, funBudget, bankTransfer]
  );

  // --- Income handlers ---
  const handleAddIncome = async () => {
    if (venues.length === 0) {
      toast.error("Nessuna sede disponibile. Crea prima una sede nelle impostazioni.");
      return;
    }
    const firstVenue = venues[0];
    if (firstVenue.venue_services.length === 0) {
      toast.error("Nessuna prestazione configurata per la sede. Aggiungine una nelle impostazioni.");
      return;
    }
    const firstService = firstVenue.venue_services[0];
    const rate = findCurrentRate(firstService);
    setSaving(true);
    try {
      await addIncomeEntry(
        monthWithDetails.id,
        firstVenue.id,
        firstService.id,
        firstService.name,
        0,
        rate
      );
      toast.success("Riga entrata aggiunta");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateIncome = useCallback(
    async (
      entryId: string,
      updates: {
        num_visits?: number;
        applied_rate?: number;
        service_id?: string;
        service_name?: string;
      }
    ) => {
      try {
        await updateIncomeEntry(entryId, updates);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Errore aggiornamento");
      }
    },
    [router]
  );

  const handleDeleteIncome = async (entryId: string) => {
    setSaving(true);
    try {
      await deleteIncomeEntry(entryId);
      toast.success("Riga entrata eliminata");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore eliminazione");
    } finally {
      setSaving(false);
    }
  };

  const handleVenueChange = async (entryId: string, venueId: string) => {
    const venue = venues.find((v) => v.id === venueId);
    if (!venue || venue.venue_services.length === 0) return;
    const firstService = venue.venue_services[0];
    const rate = findCurrentRate(firstService);
    try {
      const entry = monthWithDetails.income_entries.find((e) => e.id === entryId);
      if (!entry) return;
      await deleteIncomeEntry(entryId);
      await addIncomeEntry(
        monthWithDetails.id,
        venueId,
        firstService.id,
        firstService.name,
        entry.num_visits,
        rate
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore cambio sede");
    }
  };

  const handleServiceChange = async (entryId: string, venueId: string, serviceId: string) => {
    const venue = venues.find((v) => v.id === venueId);
    if (!venue) return;
    const service = venue.venue_services.find((s) => s.id === serviceId);
    if (!service) return;
    const rate = findCurrentRate(service);
    try {
      const entry = monthWithDetails.income_entries.find((e) => e.id === entryId);
      if (!entry) return;
      await deleteIncomeEntry(entryId);
      await addIncomeEntry(
        monthWithDetails.id,
        venueId,
        service.id,
        service.name,
        entry.num_visits,
        rate
      );
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore cambio prestazione");
    }
  };

  // --- Fixed expenses handlers ---
  const handleAddExpense = async () => {
    setSaving(true);
    try {
      await addFixedExpense(monthWithDetails.id, "Nuova spesa", 0);
      toast.success("Spesa aggiunta");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateExpense = useCallback(
    async (expenseId: string, updates: { name?: string; amount?: number }) => {
      try {
        await updateFixedExpense(expenseId, updates);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Errore aggiornamento");
      }
    },
    [router]
  );

  const handleDeleteExpense = async (expenseId: string) => {
    setSaving(true);
    try {
      await deleteFixedExpense(expenseId);
      toast.success("Spesa eliminata");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore eliminazione");
    } finally {
      setSaving(false);
    }
  };

  // --- Month field handlers ---
  const handleUpdateMonth = useCallback(
    async (updates: { fun_budget?: number; bank_transfer?: number; notes?: string }) => {
      try {
        await updateMonth(monthWithDetails.id, updates);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Errore aggiornamento");
      }
    },
    [monthWithDetails.id, router]
  );

  const totalAnnualQuota = annualExpenses.reduce((sum, e) => sum + e.monthly_quota, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/months">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <h2 className="text-2xl font-bold">
          {formatMonthYear(monthWithDetails.month, monthWithDetails.year)}
        </h2>
      </div>

      {/* Two column layout */}
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        {/* Left column */}
        <div className="space-y-6">
          {/* Income Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle>Entrate</CardTitle>
              {isOwner && (
                <Button size="sm" onClick={handleAddIncome} disabled={saving}>
                  <Plus className="mr-1 h-4 w-4" />
                  <span className="hidden sm:inline">Aggiungi riga</span>
                  <span className="sm:hidden">Aggiungi</span>
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {/* Desktop: Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sede</TableHead>
                      <TableHead>Prestazione</TableHead>
                      <TableHead className="w-[100px]">N° Visite</TableHead>
                      <TableHead className="w-[120px]">Tariffa</TableHead>
                      <TableHead className="w-[120px] text-right">Subtotale</TableHead>
                      {isOwner && <TableHead className="w-[60px]">Azioni</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthWithDetails.income_entries.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={isOwner ? 6 : 5}
                          className="text-center text-muted-foreground"
                        >
                          Nessuna entrata registrata.
                        </TableCell>
                      </TableRow>
                    ) : (
                      monthWithDetails.income_entries.map((entry) => (
                        <IncomeRow
                          key={entry.id}
                          entry={entry}
                          venues={venues}
                          isOwner={isOwner}
                          onVenueChange={handleVenueChange}
                          onServiceChange={handleServiceChange}
                          onUpdate={handleUpdateIncome}
                          onDelete={handleDeleteIncome}
                        />
                      ))
                    )}
                  </TableBody>
                  {monthWithDetails.income_entries.length > 0 && (
                    <TableFooter>
                      <TableRow>
                        <TableCell colSpan={isOwner ? 4 : 4} className="font-semibold">
                          Totale lordo
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(summary.grossIncome)}
                        </TableCell>
                        {isOwner && <TableCell />}
                      </TableRow>
                    </TableFooter>
                  )}
                </Table>
              </div>

              {/* Mobile: Card list */}
              <div className="block md:hidden space-y-3">
                {monthWithDetails.income_entries.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-4">
                    Nessuna entrata registrata.
                  </p>
                ) : (
                  <>
                    {monthWithDetails.income_entries.map((entry) => (
                      <IncomeCardMobile
                        key={entry.id}
                        entry={entry}
                        venues={venues}
                        isOwner={isOwner}
                        onVenueChange={handleVenueChange}
                        onServiceChange={handleServiceChange}
                        onUpdate={handleUpdateIncome}
                        onDelete={handleDeleteIncome}
                      />
                    ))}
                    <div className="flex items-center justify-between pt-2 border-t font-semibold text-sm">
                      <span>Totale lordo</span>
                      <span>{formatCurrency(summary.grossIncome)}</span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Fixed Expenses Section */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle>Spese Fisse</CardTitle>
              {isOwner && (
                <Button size="sm" onClick={handleAddExpense} disabled={saving}>
                  <Plus className="mr-1 h-4 w-4" />
                  <span className="hidden sm:inline">Aggiungi spesa</span>
                  <span className="sm:hidden">Aggiungi</span>
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {/* Desktop: Table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead className="w-[150px]">Importo</TableHead>
                      {isOwner && <TableHead className="w-[60px]">Azioni</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthWithDetails.fixed_expenses.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={isOwner ? 3 : 2}
                          className="text-center text-muted-foreground"
                        >
                          Nessuna spesa fissa.
                        </TableCell>
                      </TableRow>
                    ) : (
                      monthWithDetails.fixed_expenses.map((expense) => (
                        <ExpenseRow
                          key={expense.id}
                          expense={expense}
                          isOwner={isOwner}
                          onUpdate={handleUpdateExpense}
                          onDelete={handleDeleteExpense}
                        />
                      ))
                    )}
                  </TableBody>
                  {monthWithDetails.fixed_expenses.length > 0 && (
                    <TableFooter>
                      <TableRow>
                        <TableCell className="font-semibold">Totale spese fisse</TableCell>
                        <TableCell className="font-semibold">
                          {formatCurrency(summary.totalFixedExpenses)}
                        </TableCell>
                        {isOwner && <TableCell />}
                      </TableRow>
                    </TableFooter>
                  )}
                </Table>
              </div>

              {/* Mobile: Card list */}
              <div className="block md:hidden space-y-3">
                {monthWithDetails.fixed_expenses.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm py-4">
                    Nessuna spesa fissa.
                  </p>
                ) : (
                  <>
                    {monthWithDetails.fixed_expenses.map((expense) => (
                      <ExpenseCardMobile
                        key={expense.id}
                        expense={expense}
                        isOwner={isOwner}
                        onUpdate={handleUpdateExpense}
                        onDelete={handleDeleteExpense}
                      />
                    ))}
                    <div className="flex items-center justify-between pt-2 border-t font-semibold text-sm">
                      <span>Totale spese fisse</span>
                      <span>{formatCurrency(summary.totalFixedExpenses)}</span>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Annual Quotas (read-only) */}
          <Card>
            <CardHeader>
              <CardTitle>Quote Annuali</CardTitle>
            </CardHeader>
            <CardContent>
              {annualExpenses.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nessuna spesa annuale configurata.
                </p>
              ) : (
                <div className="space-y-2">
                  {annualExpenses.map((ae) => (
                    <div key={ae.id} className="flex items-center justify-between text-sm">
                      <span>{ae.name}</span>
                      <span className="font-medium">{formatCurrency(ae.monthly_quota)}</span>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex items-center justify-between font-semibold">
                    <span>Totale mensile</span>
                    <span>{formatCurrency(totalAnnualQuota)}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary Panel */}
          <Card className="lg:sticky lg:top-6">
            <CardHeader>
              <CardTitle>Riepilogo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SummaryLine label="Lordo" value={summary.grossIncome} />
              <SummaryLine label="Tasse (25%)" value={-summary.taxAmount} negative />
              <SummaryLine label="Spese Fisse" value={-summary.totalFixedExpenses} negative />
              <SummaryLine label="Quote Annuali" value={-summary.totalAnnualQuota} negative />

              <Separator />

              {/* Fun Budget (editable) */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Budget Svago</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  className="w-full md:w-[120px] text-right"
                  value={funBudget}
                  onChange={(e) => setFunBudget(Number(e.target.value))}
                  onBlur={() => handleUpdateMonth({ fun_budget: funBudget })}
                  disabled={!isOwner}
                  min={0}
                  step={0.01}
                />
              </div>

              {/* Bank Transfer (editable) */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm">Bonifico Bancario</span>
                <Input
                  type="number"
                  inputMode="decimal"
                  className="w-full md:w-[120px] text-right"
                  value={bankTransfer}
                  onChange={(e) => setBankTransfer(Number(e.target.value))}
                  onBlur={() => handleUpdateMonth({ bank_transfer: bankTransfer })}
                  disabled={!isOwner}
                  min={0}
                  step={0.01}
                />
              </div>

              <Separator />

              {/* Net Available */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">Netto Disponibile</span>
                <span
                  className={`text-lg font-bold ${
                    summary.netAvailable >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {formatCurrency(summary.netAvailable)}
                </span>
              </div>

              <Separator />

              {/* Notes */}
              <div className="space-y-2">
                <span className="text-sm font-medium">Note</span>
                <Textarea
                  placeholder="Aggiungi note per questo mese..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  onBlur={() => handleUpdateMonth({ notes })}
                  disabled={!isOwner}
                  rows={3}
                  className="w-full"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// --- Sub-components ---

interface IncomeRowProps {
  entry: IncomeEntry & { venue: Venue };
  venues: VenueWithServices[];
  isOwner: boolean;
  onVenueChange: (entryId: string, venueId: string) => void;
  onServiceChange: (entryId: string, venueId: string, serviceId: string) => void;
  onUpdate: (
    entryId: string,
    updates: {
      num_visits?: number;
      applied_rate?: number;
      service_id?: string;
      service_name?: string;
    }
  ) => void;
  onDelete: (entryId: string) => void;
}

function IncomeRow({
  entry,
  venues,
  isOwner,
  onVenueChange,
  onServiceChange,
  onUpdate,
  onDelete,
}: IncomeRowProps) {
  const [numVisits, setNumVisits] = useState(entry.num_visits);
  const [appliedRate, setAppliedRate] = useState(entry.applied_rate);
  const subtotal = calculateSubtotal(numVisits, appliedRate);
  const isFixedMonthly = entry.service_id === null;

  // Find the current venue to get its services
  const currentVenue = venues.find((v) => v.id === entry.venue_id);
  const services = currentVenue?.venue_services ?? [];

  return (
    <TableRow>
      {/* Sede */}
      <TableCell>
        {isFixedMonthly ? (
          <div className="flex items-center gap-2">
            <span>{entry.venue?.name ?? "\u2014"}</span>
            <Badge variant="secondary" className="text-xs">Fisso mensile</Badge>
          </div>
        ) : isOwner ? (
          <Select
            value={entry.venue_id}
            onValueChange={(v) => onVenueChange(entry.id, v)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {venues.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span>{entry.venue?.name ?? "\u2014"}</span>
        )}
      </TableCell>
      {/* Prestazione */}
      <TableCell>
        {isFixedMonthly ? (
          <span className="text-muted-foreground">\u2014</span>
        ) : isOwner ? (
          <Select
            value={entry.service_id ?? ""}
            onValueChange={(serviceId) => onServiceChange(entry.id, entry.venue_id, serviceId)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {services.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span>{entry.service_name ?? "\u2014"}</span>
        )}
      </TableCell>
      {/* N Visite */}
      <TableCell>
        {isFixedMonthly ? (
          <span className="text-muted-foreground">1</span>
        ) : (
          <Input
            type="number"
            value={numVisits}
            onChange={(e) => setNumVisits(Number(e.target.value))}
            onBlur={() => onUpdate(entry.id, { num_visits: numVisits })}
            disabled={!isOwner}
            min={0}
            className="w-full"
          />
        )}
      </TableCell>
      {/* Tariffa */}
      <TableCell>
        <Input
          type="number"
          value={appliedRate}
          onChange={(e) => setAppliedRate(Number(e.target.value))}
          onBlur={() => onUpdate(entry.id, { applied_rate: appliedRate })}
          disabled={!isOwner}
          min={0}
          step={0.01}
          className="w-full"
        />
      </TableCell>
      {/* Subtotale */}
      <TableCell className="text-right font-medium">{formatCurrency(subtotal)}</TableCell>
      {/* Azioni */}
      {isOwner && (
        <TableCell>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(entry.id)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  );
}

// --- Mobile Income Card ---

function IncomeCardMobile({
  entry,
  venues,
  isOwner,
  onVenueChange,
  onServiceChange,
  onUpdate,
  onDelete,
}: IncomeRowProps) {
  const [numVisits, setNumVisits] = useState(entry.num_visits);
  const [appliedRate, setAppliedRate] = useState(entry.applied_rate);
  const subtotal = calculateSubtotal(numVisits, appliedRate);
  const isFixedMonthly = entry.service_id === null;

  const currentVenue = venues.find((v) => v.id === entry.venue_id);
  const services = currentVenue?.venue_services ?? [];

  return (
    <div className="rounded-lg border p-3 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isFixedMonthly && (
            <Badge variant="secondary" className="text-xs">Fisso mensile</Badge>
          )}
          <span className="font-medium text-sm">{entry.venue?.name ?? "\u2014"}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">{formatCurrency(subtotal)}</span>
          {isOwner && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-destructive hover:text-destructive"
              onClick={() => onDelete(entry.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {isFixedMonthly ? (
        <div className="space-y-2">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Importo</label>
            <Input
              type="number"
              inputMode="decimal"
              value={appliedRate}
              onChange={(e) => setAppliedRate(Number(e.target.value))}
              onBlur={() => onUpdate(entry.id, { applied_rate: appliedRate })}
              disabled={!isOwner}
              min={0}
              step={0.01}
              className="w-full"
            />
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Sede select */}
          {isOwner && (
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Sede</label>
              <Select
                value={entry.venue_id}
                onValueChange={(v) => onVenueChange(entry.id, v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {venues.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Service select */}
          {isOwner && (
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Prestazione</label>
              <Select
                value={entry.service_id ?? ""}
                onValueChange={(serviceId) => onServiceChange(entry.id, entry.venue_id, serviceId)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Visits + Rate side by side */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">N° Visite</label>
              <Input
                type="number"
                inputMode="numeric"
                value={numVisits}
                onChange={(e) => setNumVisits(Number(e.target.value))}
                onBlur={() => onUpdate(entry.id, { num_visits: numVisits })}
                disabled={!isOwner}
                min={0}
                className="w-full"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Tariffa</label>
              <Input
                type="number"
                inputMode="decimal"
                value={appliedRate}
                onChange={(e) => setAppliedRate(Number(e.target.value))}
                onBlur={() => onUpdate(entry.id, { applied_rate: appliedRate })}
                disabled={!isOwner}
                min={0}
                step={0.01}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Desktop Expense Row ---

interface ExpenseRowProps {
  expense: FixedExpense;
  isOwner: boolean;
  onUpdate: (expenseId: string, updates: { name?: string; amount?: number }) => void;
  onDelete: (expenseId: string) => void;
}

function ExpenseRow({ expense, isOwner, onUpdate, onDelete }: ExpenseRowProps) {
  const [name, setName] = useState(expense.name);
  const [amount, setAmount] = useState(expense.amount);

  return (
    <TableRow>
      <TableCell>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => onUpdate(expense.id, { name })}
          disabled={!isOwner}
          className="w-full"
        />
      </TableCell>
      <TableCell>
        <Input
          type="number"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          onBlur={() => onUpdate(expense.id, { amount })}
          disabled={!isOwner}
          min={0}
          step={0.01}
          className="w-full"
        />
      </TableCell>
      {isOwner && (
        <TableCell>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(expense.id)}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  );
}

// --- Mobile Expense Card ---

function ExpenseCardMobile({ expense, isOwner, onUpdate, onDelete }: ExpenseRowProps) {
  const [name, setName] = useState(expense.name);
  const [amount, setAmount] = useState(expense.amount);

  return (
    <div className="rounded-lg border p-3 space-y-2">
      <div className="flex items-center justify-between">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => onUpdate(expense.id, { name })}
          disabled={!isOwner}
          className="w-full mr-2"
        />
        {isOwner && (
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0 text-destructive hover:text-destructive"
            onClick={() => onDelete(expense.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <div className="space-y-1">
        <label className="text-xs text-muted-foreground">Importo</label>
        <Input
          type="number"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          onBlur={() => onUpdate(expense.id, { amount })}
          disabled={!isOwner}
          min={0}
          step={0.01}
          className="w-full"
        />
      </div>
    </div>
  );
}

function SummaryLine({
  label,
  value,
  negative,
}: {
  label: string;
  value: number;
  negative?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span>{label}</span>
      <span className={negative ? "text-muted-foreground" : "font-medium"}>
        {formatCurrency(Math.abs(value))}
        {negative ? " \u2212" : ""}
      </span>
    </div>
  );
}
