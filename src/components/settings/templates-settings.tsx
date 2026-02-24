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
  addExpenseTemplate,
  updateExpenseTemplate,
  deleteExpenseTemplate,
} from "@/lib/actions/expenses";
import { formatCurrency } from "@/lib/utils/format";
import type { ExpenseTemplate } from "@/lib/types/models";

interface TemplatesSettingsProps {
  templates: ExpenseTemplate[];
  workspaceId: string;
}

export function TemplatesSettings({
  templates,
  workspaceId,
}: TemplatesSettingsProps) {
  const router = useRouter();

  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addAmount, setAddAmount] = useState("");

  const [editTemplate, setEditTemplate] = useState<ExpenseTemplate | null>(null);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");

  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    if (!addName.trim() || !addAmount) return;
    setLoading(true);
    try {
      await addExpenseTemplate(workspaceId, addName.trim(), parseFloat(addAmount));
      toast.success("Template creato");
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
    if (!editTemplate || !editName.trim() || !editAmount) return;
    setLoading(true);
    try {
      await updateExpenseTemplate(editTemplate.id, {
        name: editName.trim(),
        default_amount: parseFloat(editAmount),
      });
      toast.success("Template aggiornato");
      setEditTemplate(null);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nell'aggiornamento"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(templateId: string) {
    setLoading(true);
    try {
      await deleteExpenseTemplate(templateId);
      toast.success("Template eliminato");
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
          Configura i template per le spese fisse ricorrenti.
        </p>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Nuovo Template
        </Button>
      </div>

      {templates.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Nessun template configurato.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Importo Default</TableHead>
              <TableHead className="w-[100px]">Azioni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {templates.map((template) => (
              <TableRow key={template.id}>
                <TableCell className="font-medium">{template.name}</TableCell>
                <TableCell>{formatCurrency(template.default_amount)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditTemplate(template);
                        setEditName(template.name);
                        setEditAmount(template.default_amount.toString());
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDelete(template.id)}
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
            <DialogTitle>Nuovo Template Spesa</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="tmpl-name">Nome</Label>
              <Input
                id="tmpl-name"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="Es. Affitto studio"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tmpl-amount">Importo Default (EUR)</Label>
              <Input
                id="tmpl-amount"
                type="number"
                step="0.01"
                min="0"
                value={addAmount}
                onChange={(e) => setAddAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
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
        open={editTemplate !== null}
        onOpenChange={(open) => !open && setEditTemplate(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Modifica Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-tmpl-name">Nome</Label>
              <Input
                id="edit-tmpl-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-tmpl-amount">Importo Default (EUR)</Label>
              <Input
                id="edit-tmpl-amount"
                type="number"
                step="0.01"
                min="0"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditTemplate(null)}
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
