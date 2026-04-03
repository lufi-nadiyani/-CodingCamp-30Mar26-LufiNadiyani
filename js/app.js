// ===== Constants =====
const STORAGE_KEY = "expense-transactions";
const CATEGORIES_KEY = "expense-custom-categories";
const THEME_KEY = "expense-theme";

const BUILTIN_CATEGORIES = ["Food", "Transport", "Fun"];

const BUILTIN_COLORS = {
  Food:      "#f59e0b",
  Transport: "#ef4444",
  Fun:       "#06b6d4",
};

// Palette for dynamically assigned custom category colors
const CUSTOM_COLOR_PALETTE = [
  "#6366f1", "#ec4899", "#14b8a6", "#f97316",
  "#8b5cf6", "#06b6d4", "#84cc16", "#ef4444",
];

// ===== State =====
let transactions = [];
let customCategories = []; // array of { name, color }
let chartInstance = null;
let currentSort = "date-desc";

// ===== Storage Helpers =====

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function saveToStorage() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem(CATEGORIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveCustomCategories() {
  localStorage.setItem(CATEGORIES_KEY, JSON.stringify(customCategories));
}

// ===== Theme =====

function loadTheme() {
  return localStorage.getItem(THEME_KEY) || "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const themeIcon = document.querySelector("#theme-toggle .theme-icon");
  if (themeIcon) {
    themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
  }
  localStorage.setItem(THEME_KEY, theme);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
}

// ===== Category Helpers =====

/** Get all categories (builtin + custom) - Custom categories appear before Fun */
function getAllCategories() {
  const customNames = customCategories.map(c => c.name);
  return [...BUILTIN_CATEGORIES.filter(c => c !== "Fun"), ...customNames, "Fun"];
}

/** Get color for any category */
function getCategoryColor(name) {
  if (BUILTIN_COLORS[name]) return BUILTIN_COLORS[name];
  const custom = customCategories.find(c => c.name === name);
  return custom ? custom.color : "#9ca3af";
}

/** Assign next available color from palette */
function nextCustomColor() {
  if (customCategories.length === 0) return CUSTOM_COLOR_PALETTE[0];
  return CUSTOM_COLOR_PALETTE[customCategories.length % CUSTOM_COLOR_PALETTE.length];
}

// ===== Core Data Functions =====

function computeBalance(txns) {
  return txns.reduce((sum, t) => sum + t.amount, 0);
}

function computeCategoryTotals(txns) {
  return txns.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});
}

function validateTransaction(name, amount) {
  const nameError = name.trim() === "" ? "Item name is required" : "";
  let amountError = "";
  if (amount === "" || amount === null || amount === undefined) {
    amountError = "Amount is required";
  } else if (isNaN(Number(amount)) || Number(amount) <= 0) {
    amountError = "Amount must be a positive number";
  }
  return { nameError, amountError };
}

/** Sort a copy of transactions based on currentSort */
function getSortedTransactions() {
  const copy = [...transactions];
  switch (currentSort) {
    case "date-asc":    return copy;
    case "date-desc":   return copy.reverse();
    case "amount-desc": return copy.sort((a, b) => b.amount - a.amount);
    case "amount-asc":  return copy.sort((a, b) => a.amount - b.amount);
    case "category-asc":  return copy.sort((a, b) => a.category.localeCompare(b.category));
    case "category-desc": return copy.sort((a, b) => b.category.localeCompare(a.category));
    default: return copy.reverse();
  }
}

// ===== Render Functions =====

function renderBalance() {
  const balanceEl = document.getElementById("balance");
  if (balanceEl) {
    balanceEl.textContent = "$" + computeBalance(transactions).toFixed(2);
  }
}

function renderTransactionList() {
  const list = document.getElementById("transaction-list");
  const placeholder = document.getElementById("list-placeholder");

  if (!list) return;

  Array.from(list.querySelectorAll(".transaction-item")).forEach(el => el.remove());

  if (transactions.length === 0) {
    if (placeholder) placeholder.style.display = "";
    return;
  }

  if (placeholder) placeholder.style.display = "none";

  getSortedTransactions().forEach(t => {
    const color = getCategoryColor(t.category);
    const li = document.createElement("li");
    li.className = "transaction-item";
    li.innerHTML = `
      <div class="transaction-info">
        <span class="transaction-name">${escapeHtml(t.name)}</span>
        <div class="transaction-meta">
          <span class="transaction-amount">$${t.amount.toFixed(2)}</span>
          <span class="category-badge" style="background:${color}20; color:${color};">${escapeHtml(t.category)}</span>
        </div>
      </div>
      <button class="btn-delete" data-id="${t.id}" aria-label="Delete ${escapeHtml(t.name)}">&#x2715;</button>
    `;
    list.appendChild(li);
  });

  // Re-attach delete events
  document.querySelectorAll(".btn-delete").forEach(btn => {
    btn.removeEventListener("click", handleDeleteClick);
    btn.addEventListener("click", handleDeleteClick);
  });
}

function handleDeleteClick(e) {
  const id = e.currentTarget.getAttribute("data-id");
  if (id) deleteTransaction(id);
}

function renderChart() {
  const canvas = document.getElementById("spending-chart");
  const placeholder = document.getElementById("chart-placeholder");

  if (!canvas) return;

  if (transactions.length === 0) {
    if (placeholder) placeholder.style.display = "";
    if (chartInstance) { chartInstance.destroy(); chartInstance = null; }
    return;
  }

  if (placeholder) placeholder.style.display = "none";

  if (typeof Chart === "undefined") {
    if (placeholder) {
      placeholder.textContent = "Chart unavailable (CDN failed to load)";
      placeholder.style.display = "";
    }
    return;
  }

  const totals = computeCategoryTotals(transactions);
  const labels = Object.keys(totals);
  const data = labels.map(l => totals[l]);
  const colors = labels.map(l => getCategoryColor(l));

  if (chartInstance) {
    chartInstance.data.labels = labels;
    chartInstance.data.datasets[0].data = data;
    chartInstance.data.datasets[0].backgroundColor = colors;
    chartInstance.update();
  } else {
    chartInstance = new Chart(canvas, {
      type: "pie",
      data: {
        labels,
        datasets: [{ data, backgroundColor: colors, borderWidth: 2, borderColor: "#fff" }],
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: {
              label: ctx => ` ${ctx.label}: $${ctx.parsed.toFixed(2)}`,
            },
          },
        },
      },
    });
  }
}

/** Rebuild the category select dropdown (FIXED: this function was missing) */
function renderCategorySelect() {
  const select = document.getElementById("category");
  if (!select) return;
  
  const currentValue = select.value;
  const allCategories = getAllCategories();
  
  // Clear and rebuild options
  select.innerHTML = "";
  allCategories.forEach(cat => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    select.appendChild(option);
  });
  
  // Restore previous selection if still valid
  if (allCategories.includes(currentValue)) {
    select.value = currentValue;
  } else if (allCategories.length > 0) {
    select.value = allCategories[0];
  }
}

/** Rebuild the category picker buttons (one per category, single column) */
function renderCategoryPicker() {
  const picker = document.getElementById("category-picker");
  const hiddenInput = document.getElementById("category");
  if (!picker || !hiddenInput) return;
  
  const currentVal = hiddenInput.value;

  picker.innerHTML = "";

  getAllCategories().forEach(name => {
    const color = getCategoryColor(name);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "category-btn" + (name === currentVal ? " selected" : "");
    btn.dataset.value = name;
    btn.innerHTML = `<span class="cat-dot" style="background:${color};"></span>${escapeHtml(name)}`;
    btn.addEventListener("click", () => {
      hiddenInput.value = name;
      picker.querySelectorAll(".category-btn").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
    picker.appendChild(btn);
  });

  // Ensure hidden input has a valid value
  if (!getAllCategories().includes(hiddenInput.value)) {
    hiddenInput.value = getAllCategories()[0] || "";
    const first = picker.querySelector(".category-btn");
    if (first) first.classList.add("selected");
  }
}

/** Render the list of custom category tags in the manager panel */
function renderCustomCategoryList() {
  const container = document.getElementById("custom-category-list");
  if (!container) return;
  
  container.innerHTML = "";
  
  if (customCategories.length === 0) {
    container.innerHTML = '<span class="empty-cats">No custom categories yet. Add one above!</span>';
    return;
  }
  
  customCategories.forEach(cat => {
    const tag = document.createElement("div");
    tag.className = "custom-category-tag";
    tag.style.borderLeftColor = cat.color;
    tag.innerHTML = `
      <span class="cat-dot" style="background:${cat.color};"></span>
      <span>${escapeHtml(cat.name)}</span>
      <button class="remove-cat-btn" data-name="${escapeHtml(cat.name)}" title="Remove ${escapeHtml(cat.name)}">&#x2715;</button>
    `;
    container.appendChild(tag);
  });
}

function renderAll() {
  renderBalance();
  renderTransactionList();
  renderChart();
}

// ===== Utility =====

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ===== Transaction Actions =====

function addTransaction(name, amount, category) {
  const id = (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID()
    : Date.now().toString();
  transactions.unshift({ id, name: name.trim(), amount: Number(amount), category });
  saveToStorage();
  renderAll();
  renderCategorySelect(); // Keep dropdown in sync
}

function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveToStorage();
  renderAll();
}

// ===== Custom Category Actions =====

function addCustomCategory(name) {
  const trimmed = name.trim();
  if (!trimmed) return "Category name is required";
  if (getAllCategories().map(c => c.toLowerCase()).includes(trimmed.toLowerCase())) {
    return "Category already exists";
  }
  customCategories.push({ name: trimmed, color: nextCustomColor() });
  saveCustomCategories();
  renderCategorySelect();    // Update dropdown options
  renderCustomCategoryList(); // Update manager list
  renderAll();               // Refresh chart if needed
  return "";
}

function removeCustomCategory(name) {
  // Check if category is used in any transaction
  const isUsed = transactions.some(t => t.category === name);
  if (isUsed) {
    const errorEl = document.getElementById("new-category-error");
    if (errorEl) {
      errorEl.textContent = `Cannot delete "${name}" - used in existing transactions`;
      setTimeout(() => {
        if (errorEl) errorEl.textContent = "";
      }, 3000);
    }
    return;
  }
  
  customCategories = customCategories.filter(c => c.name !== name);
  saveCustomCategories();
  renderCategorySelect();    // Update dropdown options
  renderCustomCategoryList(); // Update manager list
  renderAll();               // Refresh chart
}

// ===== Event Wiring =====

// Theme toggle
const themeToggle = document.getElementById("theme-toggle");
if (themeToggle) {
  themeToggle.addEventListener("click", toggleTheme);
}

// Form submit
const form = document.getElementById("transaction-form");
if (form) {
  form.addEventListener("submit", function (e) {
    e.preventDefault();

    const nameInput = document.getElementById("item-name");
    const amountInput = document.getElementById("amount");
    const categoryInput = document.getElementById("category");

    if (!nameInput || !amountInput || !categoryInput) return;

    const { nameError, amountError } = validateTransaction(nameInput.value, amountInput.value);
    
    const nameErrorSpan = document.getElementById("name-error");
    const amountErrorSpan = document.getElementById("amount-error");
    
    if (nameErrorSpan) nameErrorSpan.textContent = nameError;
    if (amountErrorSpan) amountErrorSpan.textContent = amountError;
    if (nameError || amountError) return;

    addTransaction(nameInput.value, amountInput.value, categoryInput.value);
    nameInput.value = "";
    amountInput.value = "";
    const allCats = getAllCategories();
    if (allCats.length > 0) categoryInput.value = allCats[0];
    nameInput.focus();
  });
}

// Delete transaction (delegated)
const transactionList = document.getElementById("transaction-list");
if (transactionList) {
  transactionList.addEventListener("click", function (e) {
    const btn = e.target.closest(".btn-delete");
    if (btn && btn.dataset.id) {
      deleteTransaction(btn.dataset.id);
    }
  });
}

// Sort change
const sortSelect = document.getElementById("sort-select");
if (sortSelect) {
  sortSelect.addEventListener("change", function () {
    currentSort = this.value;
    renderTransactionList();
  });
}

// Toggle custom category manager panel
const toggleBtn = document.getElementById("toggle-add-category");
const managerPanel = document.getElementById("custom-category-manager");

if (toggleBtn && managerPanel) {
  toggleBtn.addEventListener("click", function () {
    const isHidden = managerPanel.style.display === "none" || getComputedStyle(managerPanel).display === "none";
    managerPanel.style.display = isHidden ? "block" : "none";
    this.textContent = isHidden ? "− Hide Category Manager" : "+ Add Custom Category";
  });
}

// Save new custom category
const saveBtn = document.getElementById("save-category-btn");
const newCatInput = document.getElementById("new-category-input");
const catErrorSpan = document.getElementById("new-category-error");

if (saveBtn && newCatInput) {
  saveBtn.addEventListener("click", function () {
    const err = addCustomCategory(newCatInput.value);
    if (catErrorSpan) {
      catErrorSpan.textContent = err || "";
      if (!err) {
        newCatInput.value = "";
        setTimeout(() => {
          if (catErrorSpan) catErrorSpan.textContent = "";
        }, 2000);
      }
    }
  });
}

if (newCatInput) {
  newCatInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (saveBtn) saveBtn.click();
    }
  });
}

// Remove custom category (delegated)
const customCatList = document.getElementById("custom-category-list");
if (customCatList) {
  customCatList.addEventListener("click", function (e) {
    const btn = e.target.closest(".remove-cat-btn");
    if (btn && btn.dataset.name) {
      removeCustomCategory(btn.dataset.name);
    }
  });
}

// ===== Initialization =====

document.addEventListener("DOMContentLoaded", function () {
  applyTheme(loadTheme());
  customCategories = loadCustomCategories();
  transactions = loadFromStorage();
  renderCategorySelect();     // Now this function exists!
  renderCustomCategoryList();
  renderAll();
  
  // Initialize manager panel as hidden
  if (managerPanel) managerPanel.style.display = "none";
  if (toggleBtn) toggleBtn.textContent = "+ Add Custom Category";
});