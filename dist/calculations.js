// calculations.ts – financial calculations and number formatting
/** Rest operator: adds any number of amounts together. */
export const sumAmounts = (...amounts) => amounts.reduce((total, amount) => total + amount, 0);
export const calculateIncome = (list) => sumAmounts(...list.filter((t) => t.type === "income").map((t) => t.amount));
export const calculateExpenses = (list) => sumAmounts(...list.filter((t) => t.type === "expense").map((t) => t.amount));
/** Total Balance = Total Income − Total Expenses */
export const calculateBalance = (list) => calculateIncome(list) - calculateExpenses(list);
export const getSummary = (list) => ({
    income: calculateIncome(list),
    expense: calculateExpenses(list),
    balance: calculateBalance(list),
    count: list.length,
});
/** Expense totals per category, biggest first. */
export const expenseByCategory = (list) => {
    const totals = list
        .filter((t) => t.type === "expense")
        .reduce((acc, { category, amount }) => {
        acc[category] = (acc[category] ?? 0) + amount;
        return acc;
    }, {});
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
};
export const formatCurrency = (amount) => {
    const sign = amount < 0 ? "-" : "";
    const value = Math.abs(amount).toLocaleString("en-US", { maximumFractionDigits: 2 });
    return `${sign}Rs. ${value}`;
};
