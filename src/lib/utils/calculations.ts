import type { IncomeEntry, FixedExpense, AnnualExpense } from "@/lib/types/models";

const TAX_RATE = 0.25;

export function calculateGrossIncome(entries: Pick<IncomeEntry, "subtotal">[]): number {
  return entries.reduce((sum, e) => sum + e.subtotal, 0);
}

export function calculateTax(gross: number): number {
  return gross * TAX_RATE;
}

export function calculateTotalFixedExpenses(expenses: Pick<FixedExpense, "amount">[]): number {
  return expenses.reduce((sum, e) => sum + e.amount, 0);
}

export function calculateTotalAnnualQuota(annualExpenses: Pick<AnnualExpense, "monthly_quota">[]): number {
  return annualExpenses.reduce((sum, e) => sum + e.monthly_quota, 0);
}

export function calculateNetAvailable(
  gross: number,
  tax: number,
  fixedExpenses: number,
  annualQuota: number,
  funBudget: number,
  bankTransfer: number
): number {
  return gross - tax - fixedExpenses - annualQuota - funBudget - bankTransfer;
}

export function calculateSubtotal(numVisits: number, rate: number): number {
  return numVisits * rate;
}

export function calculateMonthlyQuota(annualAmount: number): number {
  return Math.round((annualAmount / 12) * 100) / 100;
}

export interface MonthlySummaryCalc {
  grossIncome: number;
  taxAmount: number;
  totalFixedExpenses: number;
  totalAnnualQuota: number;
  funBudget: number;
  bankTransfer: number;
  netAvailable: number;
}

export function calculateMonthlySummary(
  incomeEntries: Pick<IncomeEntry, "subtotal">[],
  fixedExpenses: Pick<FixedExpense, "amount">[],
  annualExpenses: Pick<AnnualExpense, "monthly_quota">[],
  funBudget: number,
  bankTransfer: number
): MonthlySummaryCalc {
  const grossIncome = calculateGrossIncome(incomeEntries);
  const taxAmount = calculateTax(grossIncome);
  const totalFixedExpenses = calculateTotalFixedExpenses(fixedExpenses);
  const totalAnnualQuota = calculateTotalAnnualQuota(annualExpenses);
  const netAvailable = calculateNetAvailable(
    grossIncome, taxAmount, totalFixedExpenses, totalAnnualQuota, funBudget, bankTransfer
  );

  return {
    grossIncome,
    taxAmount,
    totalFixedExpenses,
    totalAnnualQuota,
    funBudget,
    bankTransfer,
    netAvailable,
  };
}
