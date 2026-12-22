// calculations.ts – financial calculations and number formatting

import type { Summary, Transaction } from "./types.js";

/** Rest operator: adds any number of amounts together. */
export const sumAmounts = (...amounts: number[]): number =>
  amounts.reduce((total, amount) => total + amount, 0);

export const calculateIncome = (list: Transaction[]): number =>
  sumAmounts(...list.filter((t) => t.type === "income").map((t) => t.amount));

export const calculateExpenses = (list: Transaction[]): number =>
  sumAmounts(...list.filter((t) => t.type === "expense").map((t) => t.amount));

/** Total Balance = Total Income − Total Expenses */
export const calculateBalance = (list: Transaction[]): number =>
  calculateIncome(list) - calculateExpenses(list);

export const getSummary = (list: Transaction[]): Summary => ({
  income: calculateIncome(list),
  expense: calculateExpenses(list),
  balance: calculateBalance(list),
  count: list.length,
});

/** Expense totals per category, biggest first. */
export const expenseByCategory = (list: Transaction[]): Array<[string, number]> => {
  const totals = list
    .filter((t) => t.type === "expense")
    .reduce<Record<string, number>>((acc, { category, amount }) => {
      acc[category] = (acc[category] ?? 0) + amount;
      return acc;
    }, {});
  return Object.entries(totals).sort((a, b) => b[1] - a[1]);
};

export const formatCurrency = (amount: number): string => {
  const sign = amount < 0 ? "-" : "";
  const value = Math.abs(amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${sign}Rs. ${value}`;
};
