"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  addAnnualExpense,
  updateAnnualExpense,
  deleteAnnualExpense,
} from "@/lib/actions/expenses";
import { formatCurrency } from "@/lib/utils/format";
import { calculateMonthlyQuota } from "@/lib/utils/calculations";
import type { AnnualExpense } from "@/lib/types/models";

interface AnnualExpensesSettingsProps {
  annualExpenses: AnnualExpense[];
  workspaceId: string;
}

export function AnnualExpensesSettings({
  annualExpenses,
  workspaceId,
}: AnnualExpensesSettingsProps) {
  const router = useRouter();

  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addAmount, setAddAmount] = useState("");

  const [editExpense, setEditExpense] = useState<AnnualExpense | null>(null);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");

  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    if (!addName.trim() || !addAmount) return;
    setLoading(true);
    try {
      await addAnnualExpense(workspaceId, addName.trim(), parseFloat(addAmount));
      toast.success("Spesa annuale creata");
      setAddName("");
      setAddAmount("");
      setAddOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore nella creazione");
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate() {
    if (!editExpense || !editName.trim() || !editAmount) return;
    setLoading(true);
    try {
      await updateAnnualExpense(editExpense.id, {
        name: editName.trim(),
        amount: parseFloat(editAmount),
      });
      toast.success("Spesa annuale aggiornata");
      setEditExpense(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiornamento"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(expenseId: string) {
    setLoading(true);
    try {
      await deleteAnnualExpense(expenseId);
      toast.success("Spesa annuale eliminata");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'eliminazione"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground text-sm">
          Gestisci le spese annuali che vengono ripartite mensilmente.
        </p>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuova Spesa Annuale
        </Button>
      </div>

      {annualExpenses.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Nessuna spesa annuale configurata.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Importo Annuale</TableHead>
              <TableHead>Quota Mensile</TableHead>
              <TableHead className="w-[100px]">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {annualExpenses.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="font-medium">{expense.name}</TableCell>
                <TableCell>{formatCurrency(expense.amount)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {formatCurrency(calculateMonthlyQuota(expense.amount))}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditExpense(expense);
                        setEditName(expense.name);
                        setEditAmount(expense.amount.toString());
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(expense.id)}
                      disabled={loading}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Add Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuova Spesa Annuale</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="annual-name">Nome</Label>
              <Input
                id="annual-name"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Es. Assicurazione professionale"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="annual-amount">Importo Annuale (EUR)</Label>
              <Input
                id="annual-amount"
                type="number"
                step="0.01"
                min="0"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
            {addAmount && (
              <p className="text-muted-foreground text-sm">
                Quota mensile: {formatCurrency(calculateMonthlyQuota(parseFloat(addAmount) || 0))}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddOpen(false)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleAdd} disabled={loading}>
              Crea
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog
        open={editExpense !== null}
        onOpenChange={(open) => !open && setEditExpense(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Spesa Annuale</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-annual-name">Nome</Label>
              <Input
                id="edit-annual-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-annual-amount">Importo Annuale (EUR)</Label>
              <Input
                id="edit-annual-amount"
                type="number"
                step="0.01"
                min="0"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
              />
            </div>
            {editAmount && (
              <p className="text-muted-foreground text-sm">
                Quota mensile: {formatCurrency(calculateMonthlyQuota(parseFloat(editAmount) || 0))}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditExpense(null)}
              disabled={loading}
            >
              Annulla
            </Button>
            <Button onClick={handleUpdate} disabled={loading}>
              Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
