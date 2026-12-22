// main.ts – connects the data modules to the page (DOM, events, rendering)

import { CATEGORIES } from "./types.js";
import type {
  Filters,
  FormErrors,
  FormField,
  RawTransactionInput,
  SortOrder,
  Theme,
  Transaction,
  TransactionType,
} from "./types.js";
import { loadTheme, loadTransactions, saveTheme, saveTransactions } from "./storage.js";
import {
  addTransaction,
  createSampleData,
  deleteTransaction,
  editTransaction,
  filterTransactions,
  findTransaction,
  todayISO,
  toTransactionInput,
  validateTransaction,
} from "./transactions.js";
import { expenseByCategory, formatCurrency, getSummary } from "./calculations.js";

/* ---------- DOM helpers ---------- */

const byId = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return el as T;
};

const $ = <T extends Element>(selector: string): T => {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`Missing element ${selector}`);
  return el;
};

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatDate = (iso: string): string => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  });
};

const formatMonth = (yearMonth: string): string => {
  const [year, month] = yearMonth.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

/* ---------- Elements ---------- */

const form = byId<HTMLFormElement>("transaction-form");
const titleInput = byId<HTMLInputElement>("title");
const amountInput = byId<HTMLInputElement>("amount");
const categorySelect = byId<HTMLSelectElement>("category");
const dateInput = byId<HTMLInputElement>("date");
const typeRadios = document.querySelectorAll<HTMLInputElement>('input[name="type"]');
const formHeading = byId("form-heading");
const submitButton = byId<HTMLButtonElement>("submit-btn");
const cancelButton = byId<HTMLButtonElement>("cancel-btn");

const tableBody = $<HTMLTableSectionElement>("#history-body");
const emptyState = byId("empty-state");
const emptyTitle = byId("empty-title");
const emptyText = byId("empty-text");
const sampleButton = byId<HTMLButtonElement>("sample-btn");

const searchInput = byId<HTMLInputElement>("search");
const typeFilter = byId<HTMLSelectElement>("filter-type");
const categoryFilter = byId<HTMLSelectElement>("filter-category");
const sortSelect = byId<HTMLSelectElement>("sort");
const exportButton = byId<HTMLButtonElement>("export-btn");

const monthSelect = byId<HTMLSelectElement>("month-select");
const confirmDialog = byId<HTMLDialogElement>("confirm-dialog");
const toastEl = byId("toast");

/* ---------- State ---------- */

let transactions: Transaction[] = loadTransactions();
let editingId: string | null = null;
let pendingDeleteId: string | null = null;
let overviewMonth = "all";
const filters: Filters = { search: "", type: "all", category: "all", sort: "newest" };

const persist = (): void => saveTransactions(transactions);

/* ---------- Toast ---------- */

let toastTimer: number | undefined;
const showToast = (message: string): void => {
  toastEl.textContent = message;
  toastEl.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("show"), 2400);
};

/* ---------- Form ---------- */

const selectedType = (): TransactionType =>
  document.querySelector<HTMLInputElement>('input[name="type"]:checked')?.value === "income"
    ? "income"
    : "expense";

const populateCategories = (type: TransactionType, selected = ""): void => {
  const options = CATEGORIES[type]
    .map((name) => `<option value="${name}">${name}</option>`)
    .join("");
  categorySelect.innerHTML = `<option value="">Select category</option>${options}`;
  categorySelect.value = selected;
};

const readForm = (): RawTransactionInput => ({
  title: titleInput.value,
  amount: amountInput.value,
  type: selectedType(),
  category: categorySelect.value,
  date: dateInput.value,
});

const showErrors = (errors: FormErrors): void => {
  const fields: FormField[] = ["title", "amount", "category", "date"];
  fields.forEach((field) => {
    const message = errors[field] ?? "";
    byId(`${field}-error`).textContent = message;
    byId(field).setAttribute("aria-invalid", message ? "true" : "false");
  });
};

const resetForm = (): void => {
  form.reset();
  editingId = null;
  dateInput.value = todayISO();
  populateCategories(selectedType());
  showErrors({});
  formHeading.textContent = "Add new transaction";
  submitButton.textContent = "Add transaction";
  cancelButton.hidden = true;
};

const startEdit = (id: string): void => {
  const transaction = findTransaction(transactions, id);
  if (!transaction) return;
  const { title, amount, type, category, date } = transaction;

  editingId = id;
  titleInput.value = title;
  amountInput.value = String(amount);
  typeRadios.forEach((radio) => (radio.checked = radio.value === type));
  populateCategories(type, category);
  dateInput.value = date;
  showErrors({});

  formHeading.textContent = "Edit transaction";
  submitButton.textContent = "Save changes";
  cancelButton.hidden = false;
  byId("form-panel").scrollIntoView({ behavior: "smooth", block: "center" });
  titleInput.focus();
};

form.addEventListener("submit", (event: SubmitEvent) => {
  event.preventDefault();
  const raw = readForm();
  const errors = validateTransaction(raw);
  showErrors(errors);
  if (Object.keys(errors).length > 0) return;

  const input = toTransactionInput(raw);
  if (editingId) {
    transactions = editTransaction(transactions, editingId, input);
    showToast("Transaction updated");
  } else {
    transactions = addTransaction(transactions, input);
    showToast("Transaction added");
  }
  persist();
  resetForm();
  render();
});

typeRadios.forEach((radio) =>
  radio.addEventListener("change", () => populateCategories(selectedType()))
);

cancelButton.addEventListener("click", resetForm);

/* ---------- Dashboard cards ---------- */

const renderSummary = (): void => {
  const { income, expense, balance, count } = getSummary(transactions);
  byId("total-balance").textContent = formatCurrency(balance);
  byId("total-income").textContent = formatCurrency(income);
  byId("total-expense").textContent = formatCurrency(expense);
  byId("total-count").textContent = String(count);
  byId("total-balance").classList.toggle("negative", balance < 0);
};

/* ---------- Monthly overview ---------- */

const renderOverview = (): void => {
  const months = [...new Set(transactions.map((t) => t.date.slice(0, 7)))].sort().reverse();
  if (overviewMonth !== "all" && !months.includes(overviewMonth)) overviewMonth = "all";

  monthSelect.innerHTML =
    `<option value="all">All time</option>` +
    months.map((m) => `<option value="${m}">${formatMonth(m)}</option>`).join("");
  monthSelect.value = overviewMonth;

  const scoped =
    overviewMonth === "all"
      ? transactions
      : transactions.filter((t) => t.date.startsWith(overviewMonth));
  const { income, expense, balance } = getSummary(scoped);
  const total = income + expense;
  const incomeShare = total > 0 ? (income / total) * 100 : 0;

  const donut = byId("donut");
  donut.style.background =
    total > 0
      ? `conic-gradient(var(--income) 0 ${incomeShare}%, var(--expense) ${incomeShare}% 100%)`
      : "var(--line)";
  byId("donut-balance").textContent = formatCurrency(balance);
  byId("legend-income").textContent = formatCurrency(income);
  byId("legend-expense").textContent = formatCurrency(expense);

  const note = byId("overview-note");
  note.classList.toggle("warn", balance < 0);
  if (total === 0) {
    note.textContent = "No transactions in this period yet.";
  } else if (balance < 0) {
    note.textContent = "Spending is higher than income. Check the biggest categories below.";
  } else {
    const saved = income > 0 ? Math.round((balance / income) * 100) : 0;
    note.textContent = `You kept ${saved}% of your income. Keep tracking your expenses.`;
  }

  const top = expenseByCategory(scoped).slice(0, 4);
  const biggest = top.length > 0 ? top[0][1] : 1;
  byId("category-list").innerHTML = top
    .map(
      ([name, amount]) => `
      <li>
        <span class="cat-name">${escapeHtml(name)}</span>
        <span class="cat-bar"><i style="width:${Math.max(6, (amount / biggest) * 100)}%"></i></span>
        <span class="cat-amount">${formatCurrency(amount)}</span>
      </li>`
    )
    .join("");
};

/* ---------- Transaction history ---------- */

const rowTemplate = (t: Transaction, index: number): string => {
  const { id, title, amount, type, category, date } = t;
  const sign = type === "income" ? "+" : "-";
  const label = type === "income" ? "Income" : "Expense";
  return `
    <tr>
      <td data-label="#">${index + 1}</td>
      <td data-label="Title" class="cell-title">${escapeHtml(title)}</td>
      <td data-label="Amount" class="amount ${type}">${sign}${formatCurrency(amount)}</td>
      <td data-label="Category">${escapeHtml(category)}</td>
      <td data-label="Date">${formatDate(date)}</td>
      <td data-label="Type"><span class="badge ${type}">${label}</span></td>
      <td data-label="Actions" class="actions">
        <button type="button" class="btn-edit" data-action="edit" data-id="${id}" aria-label="Edit ${escapeHtml(title)}">Edit</button>
        <button type="button" class="btn-delete" data-action="delete" data-id="${id}" aria-label="Delete ${escapeHtml(title)}">Delete</button>
      </td>
    </tr>`;
};

const renderTable = (): void => {
  const visible = filterTransactions(transactions, filters);
  tableBody.innerHTML = visible.map(rowTemplate).join("");

  const noData = transactions.length === 0;
  emptyState.hidden = visible.length > 0;
  sampleButton.hidden = !noData;
  exportButton.disabled = noData;
  if (noData) {
    emptyTitle.textContent = "No transactions yet";
    emptyText.textContent = "Add your first income or expense using the form above.";
  } else {
    emptyTitle.textContent = "No matching transactions";
    emptyText.textContent = "Change the search or filters to see more results.";
  }
  byId("history-table").hidden = visible.length === 0;
};

tableBody.addEventListener("click", (event: MouseEvent) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-action]");
  if (!button) return;
  const { action, id } = button.dataset;
  if (!id) return;

  if (action === "edit") startEdit(id);
  if (action === "delete") {
    const transaction = findTransaction(transactions, id);
    if (!transaction) return;
    pendingDeleteId = id;
    byId("confirm-text").textContent = `Delete "${transaction.title}" (${formatCurrency(transaction.amount)})? This cannot be undone.`;
    confirmDialog.showModal();
  }
});

/* ---------- Delete confirmation ---------- */

byId("confirm-yes").addEventListener("click", () => {
  if (pendingDeleteId) {
    transactions = deleteTransaction(transactions, pendingDeleteId);
    if (editingId === pendingDeleteId) resetForm();
    persist();
    render();
    showToast("Transaction deleted");
  }
  pendingDeleteId = null;
  confirmDialog.close();
});

byId("confirm-no").addEventListener("click", () => {
  pendingDeleteId = null;
  confirmDialog.close();
});

/* ---------- Search, filter, sort ---------- */

searchInput.addEventListener("input", () => {
  filters.search = searchInput.value;
  renderTable();
});

typeFilter.addEventListener("change", () => {
  filters.type = typeFilter.value === "income" || typeFilter.value === "expense" ? typeFilter.value : "all";
  renderTable();
});

categoryFilter.addEventListener("change", () => {
  filters.category = categoryFilter.value;
  renderTable();
});

sortSelect.addEventListener("change", () => {
  filters.sort = (sortSelect.value === "oldest" ? "oldest" : "newest") as SortOrder;
  renderTable();
});

monthSelect.addEventListener("change", () => {
  overviewMonth = monthSelect.value;
  renderOverview();
});

/* ---------- Extras: sample data, CSV export, theme ---------- */

sampleButton.addEventListener("click", () => {
  transactions = createSampleData();
  persist();
  render();
  showToast("Sample data loaded");
});

exportButton.addEventListener("click", () => {
  const quote = (value: string | number): string => `"${String(value).replace(/"/g, '""')}"`;
  const rows = [
    ["Title", "Amount", "Type", "Category", "Date"],
    ...filterTransactions(transactions, filters).map(({ title, amount, type, category, date }) => [
      title,
      amount,
      type,
      category,
      date,
    ]),
  ];
  const csv = rows.map((row) => row.map(quote).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "transactions.csv";
  link.click();
  URL.revokeObjectURL(url);
});

const applyTheme = (theme: Theme): void => {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll<HTMLButtonElement>("[data-theme-btn]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.themeBtn === theme));
  });
};

document.querySelectorAll<HTMLButtonElement>("[data-theme-btn]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const theme: Theme = btn.dataset.themeBtn === "dark" ? "dark" : "light";
    saveTheme(theme);
    applyTheme(theme);
  })
);

/* ---------- Start ---------- */

const render = (): void => {
  renderSummary();
  renderOverview();
  renderTable();
};

const init = (): void => {
  const allCategories = [...CATEGORIES.income, ...CATEGORIES.expense];
  categoryFilter.innerHTML =
    `<option value="all">All categories</option>` +
    allCategories.map((name) => `<option value="${name}">${name}</option>`).join("");
  applyTheme(loadTheme());
  resetForm();
  render();
};

init();
