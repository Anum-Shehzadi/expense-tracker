// types.ts – all interfaces, union types and shared constants

/** Union type: a transaction is either income or expense. */
export type TransactionType = "income" | "expense";

export type SortOrder = "newest" | "oldest";

export type Theme = "light" | "dark";

/** Main data model saved in Local Storage. */
export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
}

/** Everything a transaction has except its id (used when adding / editing). */
export type TransactionInput = Omit<Transaction, "id">;

/** Raw values exactly as typed in the form (amount is still a string). */
export interface RawTransactionInput {
  title: string;
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
}

export type FormField = "title" | "amount" | "category" | "date";
export type FormErrors = Partial<Record<FormField, string>>;

export interface Filters {
  search: string;
  type: "all" | TransactionType;
  category: string;
  sort: SortOrder;
}

export interface Summary {
  income: number;
  expense: number;
  balance: number;
  count: number;
}

export const CATEGORIES: Record<TransactionType, string[]> = {
  income: ["Salary", "Freelancing", "Business", "Other Income"],
  expense: [
    "Food",
    "Shopping",
    "Transport",
    "Bills",
    "Education",
    "Entertainment",
    "Other Expenses",
  ],
};
