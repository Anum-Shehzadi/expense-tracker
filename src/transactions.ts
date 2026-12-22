// transactions.ts – add, edit, delete, find, filter and validate transactions

import { CATEGORIES } from "./types.js";
import type {
  Filters,
  FormErrors,
  RawTransactionInput,
  Transaction,
  TransactionInput,
} from "./types.js";

export const generateId = (): string =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Today's date as YYYY-MM-DD in the user's local time zone. */
export const todayISO = (): string => {
  const now = new Date();
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

export const addTransaction = (
  list: Transaction[],
  input: TransactionInput
): Transaction[] => {
  const newTransaction: Transaction = { id: generateId(), ...input };
  return [...list, newTransaction];
};

export const editTransaction = (
  list: Transaction[],
  id: string,
  updates: Partial<TransactionInput>
): Transaction[] => list.map((t) => (t.id === id ? { ...t, ...updates } : t));

export const deleteTransaction = (list: Transaction[], id: string): Transaction[] =>
  list.filter((t) => t.id !== id);

export const findTransaction = (
  list: Transaction[],
  id: string
): Transaction | undefined => list.find((t) => t.id === id);

/** Search by title, filter by type and category, then sort by date. */
export const filterTransactions = (
  list: Transaction[],
  { search, type, category, sort }: Filters
): Transaction[] => {
  const query = search.trim().toLowerCase();
  return list
    .filter((t) => t.title.toLowerCase().includes(query))
    .filter((t) => type === "all" || t.type === type)
    .filter((t) => category === "all" || t.category === category)
    .sort((a, b) =>
      sort === "newest" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)
    );
};

export const validateTransaction = (raw: RawTransactionInput): FormErrors => {
  const errors: FormErrors = {};
  const title = raw.title.trim();
  const amount = Number(raw.amount);

  if (title.length < 2) errors.title = "Enter a title with at least 2 characters.";
  else if (title.length > 60) errors.title = "Keep the title under 60 characters.";

  if (raw.amount.trim() === "" || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = "Enter an amount greater than 0.";
  } else if (amount > 1_000_000_000) {
    errors.amount = "That amount is too large.";
  }

  if (!CATEGORIES[raw.type].includes(raw.category)) errors.category = "Choose a category.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.date)) errors.date = "Choose a date.";

  return errors;
};

/** Converts validated form values into a clean TransactionInput. */
export const toTransactionInput = (raw: RawTransactionInput): TransactionInput => {
  const { title, amount, type, category, date } = raw;
  return {
    title: title.trim(),
    amount: Math.round(Number(amount) * 100) / 100,
    type,
    category,
    date,
  };
};

/** Example data so the dashboard can be previewed quickly. */
export const createSampleData = (): Transaction[] => {
  const month = todayISO().slice(0, 7);
  const rows: Array<[string, number, TransactionInput["type"], string, string]> = [
    ["Salary", 50000, "income", "Salary", "01"],
    ["Freelance project", 30000, "income", "Freelancing", "10"],
    ["Shop sales", 20000, "income", "Business", "05"],
    ["Grocery shopping", 8500, "expense", "Food", "09"],
    ["Electricity bill", 4000, "expense", "Bills", "08"],
    ["Fuel and rides", 3500, "expense", "Transport", "06"],
    ["New shoes", 9000, "expense", "Shopping", "04"],
    ["Movie night", 4000, "expense", "Entertainment", "07"],
    ["Course fee", 6000, "expense", "Education", "02"],
  ];
  return rows.map(([title, amount, type, category, day]) => ({
    id: generateId(),
    title,
    amount,
    type,
    category,
    date: `${month}-${day}`,
  }));
};
