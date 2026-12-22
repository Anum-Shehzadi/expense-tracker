// storage.ts – everything that touches Local Storage

import type { Theme, Transaction } from "./types.js";

const TRANSACTIONS_KEY = "expense-tracker:transactions";
const THEME_KEY = "expense-tracker:theme";

/** Type guard: checks that unknown data really is a Transaction. */
const isTransaction = (value: unknown): value is Transaction => {
  if (typeof value !== "object" || value === null) return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === "string" &&
    typeof t.title === "string" &&
    typeof t.amount === "number" &&
    (t.type === "income" || t.type === "expense") &&
    typeof t.category === "string" &&
    typeof t.date === "string"
  );
};

export const loadTransactions = (): Transaction[] => {
  try {
    const raw = localStorage.getItem(TRANSACTIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTransaction) : [];
  } catch {
    return [];
  }
};

export const saveTransactions = (transactions: Transaction[]): void => {
  try {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  } catch {
    console.error("Could not save transactions to Local Storage.");
  }
};

export const loadTheme = (): Theme => {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export const saveTheme = (theme: Theme): void => {
  localStorage.setItem(THEME_KEY, theme);
};
