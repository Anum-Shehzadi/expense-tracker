// storage.ts – everything that touches Local Storage
const TRANSACTIONS_KEY = "expense-tracker:transactions";
const THEME_KEY = "expense-tracker:theme";
/** Type guard: checks that unknown data really is a Transaction. */
const isTransaction = (value) => {
    if (typeof value !== "object" || value === null)
        return false;
    const t = value;
    return (typeof t.id === "string" &&
        typeof t.title === "string" &&
        typeof t.amount === "number" &&
        (t.type === "income" || t.type === "expense") &&
        typeof t.category === "string" &&
        typeof t.date === "string");
};
export const loadTransactions = () => {
    try {
        const raw = localStorage.getItem(TRANSACTIONS_KEY);
        if (!raw)
            return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(isTransaction) : [];
    }
    catch {
        return [];
    }
};
export const saveTransactions = (transactions) => {
    try {
        localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    }
    catch {
        console.error("Could not save transactions to Local Storage.");
    }
};
export const loadTheme = () => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark")
        return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};
export const saveTheme = (theme) => {
    localStorage.setItem(THEME_KEY, theme);
};
