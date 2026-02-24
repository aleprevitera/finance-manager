"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FileText, FileSpreadsheet, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useWorkspace } from "@/lib/hooks/use-workspace";

const MONTHS = [
  { value: "1", label: "Gennaio" },
  { value: "2", label: "Febbraio" },
  { value: "3", label: "Marzo" },
  { value: "4", label: "Aprile" },
  { value: "5", label: "Maggio" },
  { value: "6", label: "Giugno" },
  { value: "7", label: "Luglio" },
  { value: "8", label: "Agosto" },
  { value: "9", label: "Settembre" },
  { value: "10", label: "Ottobre" },
  { value: "11", label: "Novembre" },
  { value: "12", label: "Dicembre" },
];

function getYearOptions() {
  const currentYear = new Date().getFullYear();
  const years: string[] = [];
  for (let y = currentYear - 5; y <= currentYear + 1; y++) {
    years.push(y.toString());
  }
  return years;
}

export function ExportOptions() {
  const { workspace } = useWorkspace();
  const currentYear = new Date().getFullYear().toString();
  const years = getYearOptions();

  const [pdfFromMonth, setPdfFromMonth] = useState("1");
  const [pdfFromYear, setPdfFromYear] = useState(currentYear);
  const [pdfToMonth, setPdfToMonth] = useState("12");
  const [pdfToYear, setPdfToYear] = useState(currentYear);
  const [pdfLoading, setPdfLoading] = useState(false);

  const [excelFromMonth, setExcelFromMonth] = useState("1");
  const [excelFromYear, setExcelFromYear] = useState(currentYear);
  const [excelToMonth, setExcelToMonth] = useState("12");
  const [excelToYear, setExcelToYear] = useState(currentYear);
  const [excelLoading, setExcelLoading] = useState(false);

  async function downloadFile(
    endpoint: string,
    fromMonth: string,
    fromYear: string,
    toMonth: string,
    toYear: string,
    filename: string
  ) {
    const params = new URLSearchParams({
      workspaceId: workspace.id,
      fromMonth,
      fromYear,
      toMonth,
      toYear,
    });

    const response = await fetch(`${endpoint}?${params.toString()}`);

    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || "Errore nel download");
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handlePdfExport() {
    setPdfLoading(true);
    try {
      await downloadFile(
        "/api/export/pdf",
        pdfFromMonth,
        pdfFromYear,
        pdfToMonth,
        pdfToYear,
        `report_${pdfFromMonth}-${pdfFromYear}_${pdfToMonth}-${pdfToYear}.pdf`
      );
      toast.success("PDF scaricato");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Errore nel download PDF");
    } finally {
      setPdfLoading(false);
    }
  }

  async function handleExcelExport() {
    setExcelLoading(true);
    try {
      await downloadFile(
        "/api/export/excel",
        excelFromMonth,
        excelFromYear,
        excelToMonth,
        excelToYear,
        `report_${excelFromMonth}-${excelFromYear}_${excelToMonth}-${excelToYear}.xlsx`
      );
      toast.success("Excel scaricato");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Errore nel download Excel"
      );
    } finally {
      setExcelLoading(false);
    }
  }

  function RangeSelector({
    fromMonth,
    setFromMonth,
    fromYear,
    setFromYear,
    toMonth,
    setToMonth,
    toYear,
    setToYear,
  }: {
    fromMonth: string;
    setFromMonth: (v: string) => void;
    fromYear: string;
    setFromYear: (v: string) => void;
    toMonth: string;
    setToMonth: (v: string) => void;
    toYear: string;
    setToYear: (v: string) => void;
  }) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Da - Mese</Label>
            <Select value={fromMonth} onValueChange={setFromMonth}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Da - Anno</Label>
            <Select value={fromYear} onValueChange={setFromYear}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>A - Mese</Label>
            <Select value={toMonth} onValueChange={setToMonth}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTHS.map((m) => (
                  <SelectItem key={m.value} value={m.value}>
                    {m.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>A - Anno</Label>
            <Select value={toYear} onValueChange={setToYear}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* PDF Export */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <FileText className="text-destructive h-8 w-8" />
            <div>
              <CardTitle>Esporta PDF</CardTitle>
              <CardDescription>
                Scarica un report in formato PDF
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <RangeSelector
            fromMonth={pdfFromMonth}
            setFromMonth={setPdfFromMonth}
            fromYear={pdfFromYear}
            setFromYear={setPdfFromYear}
            toMonth={pdfToMonth}
            setToMonth={setPdfToMonth}
            toYear={pdfToYear}
            setToYear={setPdfToYear}
          />
          <Button
            className="w-full"
            onClick={handlePdfExport}
            disabled={pdfLoading}
          >
            <Download className="mr-2 h-4 w-4" />
            {pdfLoading ? "Generazione in corso..." : "Scarica PDF"}
          </Button>
        </CardContent>
      </Card>

      {/* Excel Export */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="h-8 w-8 text-green-600" />
            <div>
              <CardTitle>Esporta Excel</CardTitle>
              <CardDescription>
                Scarica un report in formato Excel
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <RangeSelector
            fromMonth={excelFromMonth}
            setFromMonth={setExcelFromMonth}
            fromYear={excelFromYear}
            setFromYear={setExcelFromYear}
            toMonth={excelToMonth}
            setToMonth={setExcelToMonth}
            toYear={excelToYear}
            setToYear={setExcelToYear}
          />
          <Button
            className="w-full"
            onClick={handleExcelExport}
            disabled={excelLoading}
          >
            <Download className="mr-2 h-4 w-4" />
            {excelLoading ? "Generazione in corso..." : "Scarica Excel"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
