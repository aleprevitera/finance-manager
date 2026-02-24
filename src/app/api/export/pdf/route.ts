import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getExportData } from "@/lib/actions/export";
import { formatMonthYear } from "@/lib/utils/format";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const workspaceId = searchParams.get("workspaceId");
    const fromYear = searchParams.get("fromYear");
    const fromMonth = searchParams.get("fromMonth");
    const toYear = searchParams.get("toYear");
    const toMonth = searchParams.get("toMonth");

    if (!workspaceId || !fromYear || !fromMonth || !toYear || !toMonth) {
      return new NextResponse("Parametri mancanti", { status: 400 });
    }

    const data = await getExportData(
      workspaceId,
      parseInt(fromYear),
      parseInt(fromMonth),
      parseInt(toYear),
      parseInt(toMonth)
    );

    const doc = new jsPDF();

    // Title
    doc.setFontSize(16);
    doc.text("Report Finanziario", 14, 20);

    doc.setFontSize(10);
    doc.text(
      `Periodo: ${formatMonthYear(parseInt(fromMonth), parseInt(fromYear))} - ${formatMonthYear(parseInt(toMonth), parseInt(toYear))}`,
      14,
      28
    );

    const formatEur = (val: number | null) => {
      if (val === null || val === undefined) return "-";
      return new Intl.NumberFormat("it-IT", {
        style: "currency",
        currency: "EUR",
      }).format(val);
    };

    const tableHead = [
      [
        "Mese",
        "Lordo",
        "Tasse",
        "Spese Fisse",
        "Quote Annuali",
        "Svago",
        "Bonifico",
        "Netto",
      ],
    ];

    const tableBody = data.map((row) => [
      formatMonthYear(row.month, row.year),
      formatEur(row.gross_income),
      formatEur(row.tax_amount),
      formatEur(row.total_fixed_expenses),
      formatEur(row.total_annual_quota),
      formatEur(row.fun_budget),
      formatEur(row.bank_transfer),
      formatEur(row.net_available),
    ]);

    autoTable(doc, {
      startY: 35,
      head: tableHead,
      body: tableBody,
      styles: {
        fontSize: 8,
        cellPadding: 2,
      },
      headStyles: {
        fillColor: [41, 37, 36],
        textColor: [255, 255, 255],
        fontStyle: "bold",
      },
      alternateRowStyles: {
        fillColor: [245, 245, 244],
      },
    });

    const pdfBuffer = doc.output("arraybuffer");

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="report.pdf"`,
      },
    });
  } catch (err) {
    console.error("PDF export error:", err);
    return new NextResponse("Errore nella generazione del PDF", {
      status: 500,
    });
  }
}
