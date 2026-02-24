"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Copy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { createMonth, cloneMonth } from "@/lib/actions/months";
import { formatMonthYear, formatCurrency } from "@/lib/utils/format";
import { useIsOwner } from "@/lib/hooks/use-workspace";
import type { Month } from "@/lib/types/models";

const MONTHS_IT = [
  "Gennaio",
  "Febbraio",
  "Marzo",
  "Aprile",
  "Maggio",
  "Giugno",
  "Luglio",
  "Agosto",
  "Settembre",
  "Ottobre",
  "Novembre",
  "Dicembre",
];

interface MonthsListProps {
  months: Month[];
  workspaceId: string;
}

export function MonthsList({ months, workspaceId }: MonthsListProps) {
  const router = useRouter();
  const isOwner = useIsOwner();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setLoading(true);
    try {
      await createMonth(workspaceId, year, month);
      toast.success("Mese creato con successo");
      setOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore nella creazione del mese");
    } finally {
      setLoading(false);
    }
  };

  const handleClone = async () => {
    if (months.length === 0) return;

    const previousMonth = months[0];
    let nextMonth = previousMonth.month + 1;
    let nextYear = previousMonth.year;
    if (nextMonth > 12) {
      nextMonth = 1;
      nextYear += 1;
    }

    setLoading(true);
    try {
      await cloneMonth(previousMonth.id, nextYear, nextMonth);
      toast.success("Mese clonato con successo");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore nella clonazione del mese");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Mesi</h2>
        {isOwner && (
          <div className="flex gap-2">
            {months.length > 0 && (
              <Button variant="outline" onClick={handleClone} disabled={loading}>
                <Copy className="mr-2 h-4 w-4" />
                Clona dal mese precedente
              </Button>
            )}
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Nuovo Mese
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Crea nuovo mese</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="year">Anno</Label>
                    <Input
                      id="year"
                      type="number"
                      value={year}
                      onChange={(e) => setYear(Number(e.target.value))}
                      min={2020}
                      max={2099}
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="month">Mese</Label>
                    <Select
                      value={String(month)}
                      onValueChange={(v) => setMonth(Number(v))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTHS_IT.map((name, i) => (
                          <SelectItem key={i + 1} value={String(i + 1)}>
                            {name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <DialogClose asChild>
                    <Button variant="outline">Annulla</Button>
                  </DialogClose>
                  <Button onClick={handleCreate} disabled={loading}>
                    {loading ? "Creazione..." : "Crea"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>

      {months.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nessun mese creato. Clicca &quot;Nuovo Mese&quot; per iniziare.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {months.map((m) => (
            <Link key={m.id} href={`/months/${m.year}/${m.month}`}>
              <Card className="transition-colors hover:bg-muted/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">
                    {formatMonthYear(m.month, m.year)}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Budget svago</span>
                    <span>{formatCurrency(m.fun_budget)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Bonifico</span>
                    <span>{formatCurrency(m.bank_transfer)}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
