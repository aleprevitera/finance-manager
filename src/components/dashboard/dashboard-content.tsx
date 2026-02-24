"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatCurrency,
  formatMonthName,
  formatPercent,
} from "@/lib/utils/format";
import type { MonthlySummary } from "@/lib/types/models";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface DashboardData {
  summaries: MonthlySummary[];
  currentSummary?: MonthlySummary;
  expenseBreakdown: { name: string; amount: number }[];
  annualExpenses: { name: string; monthly_quota: number }[];
}

interface DashboardContentProps {
  data: DashboardData;
}

// ---------------------------------------------------------------------------
// Chart colour tokens (resolved at render via CSS custom properties)
// ---------------------------------------------------------------------------

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function shortMonth(month: number): string {
  return formatMonthName(month).slice(0, 3);
}

/** Simple linear regression on an array of numbers (y values, x = 0..n-1). */
function linearRegression(values: number[]) {
  const n = values.length;
  if (n === 0) return { slope: 0, intercept: 0 };

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumX2 += i * i;
  }

  const denominator = n * sumX2 - sumX * sumX;
  if (denominator === 0) return { slope: 0, intercept: sumY / n };

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function DashboardContent({ data }: DashboardContentProps) {
  const { summaries, currentSummary, expenseBreakdown, annualExpenses } = data;

  // ---- KPI values --------------------------------------------------------

  const grossIncome = currentSummary?.gross_income ?? 0;
  const netAvailable = currentSummary?.net_available ?? 0;
  const taxAmount = currentSummary?.tax_amount ?? 0;
  const savingsRate =
    grossIncome > 0
      ? (grossIncome -
          (currentSummary?.total_fixed_expenses ?? 0) -
          (currentSummary?.total_annual_quota ?? 0) -
          (currentSummary?.fun_budget ?? 0)) /
        grossIncome
      : 0;

  // ---- Line chart: income trend last 12 months --------------------------

  const last12 = useMemo(() => {
    const sorted = [...summaries].sort(
      (a, b) => a.year * 100 + a.month - (b.year * 100 + b.month)
    );
    return sorted.slice(-12).map((s) => ({
      label: `${shortMonth(s.month)} ${String(s.year).slice(2)}`,
      lordo: s.gross_income,
      netto: s.net_available,
    }));
  }, [summaries]);

  // ---- Pie chart: expense breakdown + annual quotas ---------------------

  const pieData = useMemo(() => {
    const items: { name: string; value: number }[] = [
      ...expenseBreakdown.map((e) => ({ name: e.name, value: e.amount })),
      ...annualExpenses.map((e) => ({
        name: `${e.name} (quota)`,
        value: e.monthly_quota,
      })),
    ];
    return items.filter((i) => i.value > 0);
  }, [expenseBreakdown, annualExpenses]);

  // ---- Bar chart: month-over-month gross income -------------------------

  const barData = useMemo(() => {
    const sorted = [...summaries].sort(
      (a, b) => a.year * 100 + a.month - (b.year * 100 + b.month)
    );
    return sorted.slice(-12).map((s) => ({
      label: `${shortMonth(s.month)} ${String(s.year).slice(2)}`,
      lordo: s.gross_income,
    }));
  }, [summaries]);

  // ---- Projection (linear regression on last 6 months) ------------------

  const projection = useMemo(() => {
    const sorted = [...summaries].sort(
      (a, b) => a.year * 100 + a.month - (b.year * 100 + b.month)
    );
    const recent = sorted.slice(-6);
    if (recent.length < 2) return null;

    const values = recent.map((s) => s.gross_income);
    const { slope, intercept } = linearRegression(values);

    // Build projected months: continue from the last month
    const lastEntry = recent[recent.length - 1];
    let projYear = lastEntry.year;
    let projMonth = lastEntry.month;

    const points: { label: string; storico: number | null; proiezione: number }[] =
      recent.map((s, i) => ({
        label: `${shortMonth(s.month)} ${String(s.year).slice(2)}`,
        storico: s.gross_income,
        proiezione: Math.round(intercept + slope * i),
      }));

    for (let j = 1; j <= 3; j++) {
      projMonth += 1;
      if (projMonth > 12) {
        projMonth = 1;
        projYear += 1;
      }
      points.push({
        label: `${shortMonth(projMonth)} ${String(projYear).slice(2)}`,
        storico: null,
        proiezione: Math.round(intercept + slope * (recent.length - 1 + j)),
      });
    }

    return { points, slope };
  }, [summaries]);

  // ---- Currency tooltip formatter ----------------------------------------

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const currencyFormatter = (value: any) => formatCurrency(Number(value ?? 0));

  // ---- Render ------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* ---- KPI Cards ------------------------------------------------- */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Lordo Mensile"
          value={formatCurrency(grossIncome)}
          color="var(--chart-1)"
        />
        <KpiCard
          title="Netto Disponibile"
          value={formatCurrency(netAvailable)}
          color="var(--chart-2)"
        />
        <KpiCard
          title="Tasse 25%"
          value={formatCurrency(taxAmount)}
          color="var(--chart-5)"
        />
        <KpiCard
          title="% Risparmio"
          value={formatPercent(savingsRate)}
          color="var(--chart-3)"
        />
      </div>

      {/* ---- Charts row ------------------------------------------------ */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Line chart - income trend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Andamento Entrate (ultimi 12 mesi)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {last12.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={last12}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} tickFormatter={currencyFormatter} />
                  <Tooltip formatter={currencyFormatter} />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="lordo"
                    name="Lordo"
                    stroke="var(--chart-1)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="netto"
                    name="Netto"
                    stroke="var(--chart-2)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm">
                Nessun dato disponibile.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Pie chart - expense breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Ripartizione Spese
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }: any) => // eslint-disable-line @typescript-eslint/no-explicit-any
                      `${name ?? ""} (${((percent ?? 0) * 100).toFixed(0)}%)`
                    }
                  >
                    {pieData.map((_, idx) => (
                      <Cell
                        key={idx}
                        fill={CHART_COLORS[idx % CHART_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={currencyFormatter} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-muted-foreground text-sm">
                Nessuna spesa registrata.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ---- Bar chart ------------------------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Confronto Lordo Mensile
          </CardTitle>
        </CardHeader>
        <CardContent>
          {barData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={currencyFormatter} />
                <Tooltip formatter={currencyFormatter} />
                <Bar
                  dataKey="lordo"
                  name="Lordo"
                  fill="var(--chart-1)"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm">
              Nessun dato disponibile.
            </p>
          )}
        </CardContent>
      </Card>

      {/* ---- Projection ------------------------------------------------ */}
      {projection && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Proiezione Lineare (3 mesi)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Basata sugli ultimi 6 mesi con regressione lineare.
              Trend:{" "}
              <span
                className={
                  projection.slope >= 0 ? "text-green-600" : "text-red-600"
                }
              >
                {projection.slope >= 0 ? "+" : ""}
                {formatCurrency(projection.slope)}/mese
              </span>
            </p>

            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={projection.points}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} tickFormatter={currencyFormatter} />
                <Tooltip formatter={currencyFormatter} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="storico"
                  name="Storico"
                  stroke="var(--chart-1)"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="proiezione"
                  name="Proiezione"
                  stroke="var(--chart-4)"
                  strokeWidth={2}
                  strokeDasharray="6 3"
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function KpiCard({
  title,
  value,
  color,
}: {
  title: string;
  value: string;
  color: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-muted-foreground text-sm font-medium">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-bold" style={{ color }}>
          {value}
        </p>
      </CardContent>
    </Card>
  );
}
