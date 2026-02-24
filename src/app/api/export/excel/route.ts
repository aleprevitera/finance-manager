import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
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

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Finance Manager";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Report");

    // Header row
    sheet.columns = [
      { header: "Mese", key: "mese", width: 20 },
      { header: "Lordo", key: "lordo", width: 15 },
      { header: "Tasse", key: "tasse", width: 15 },
      { header: "Spese Fisse", key: "spese_fisse", width: 15 },
      { header: "Quote Annuali", key: "quote_annuali", width: 15 },
      { header: "Svago", key: "svago", width: 15 },
      { header: "Bonifico", key: "bonifico", width: 15 },
      { header: "Netto", key: "netto", width: 15 },
    ];

    // Style header row
    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF292524" },
    };
    headerRow.alignment = { horizontal: "center" };

    // Data rows
    for (const row of data) {
      sheet.addRow({
        mese: formatMonthYear(row.month, row.year),
        lordo: row.gross_income ?? 0,
        tasse: row.tax_amount ?? 0,
        spese_fisse: row.total_fixed_expenses ?? 0,
        quote_annuali: row.total_annual_quota ?? 0,
        svago: row.fun_budget ?? 0,
        bonifico: row.bank_transfer ?? 0,
        netto: row.net_available ?? 0,
      });
    }

    // Format currency columns
    const eurFormat = '#,##0.00 "EUR"';
    for (let col = 2; col <= 8; col++) {
      sheet.getColumn(col).numFmt = eurFormat;
    }

    // Alternate row colors
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1 && rowNumber % 2 === 0) {
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF5F5F4" },
        };
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="report.xlsx"`,
      },
    });
  } catch (err) {
    console.error("Excel export error:", err);
    return new NextResponse("Errore nella generazione del file Excel", {
      status: 500,
    });
  }
}
