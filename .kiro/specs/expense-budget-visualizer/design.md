# Design Document: Expense & Budget Visualizer

## Overview

The Expense & Budget Visualizer is a single-page, client-side web application built with plain HTML, CSS, and Vanilla JavaScript. It allows users to log spending transactions, view a scrollable history, track a live total balance, and visualize category spending via a pie chart. All state is persisted in `localStorage`. No build tools, frameworks, or backend are required.

The app is delivered as three files:
- `index.html` — markup and CDN script tags
- `css/styles.css` — responsive layout and visual styles
- `js/app.js` — all application logic

---

## Architecture

The app follows a simple **unidirectional data flow** pattern:

```
User Action → State Mutation → localStorage Write → UI Re-render
```

All state lives in a single in-memory array (`transactions`) that is the source of truth. Every mutation (add/delete) writes the full array to `localStorage` and then re-renders all dependent UI components (transaction list, balance, chart).

```mermaid
flowchart TD
    A[User Input] --> B[Validate Input]
    B -->|Valid| C[Add to transactions array]
    B -->|Invalid| D[Show validation error]
    C --> E[Write to localStorage]
    E --> F[Re-render UI]
    F --> G[Transaction List]
    F --> H[Balance Display]
    F --> I[Pie Chart]

    J[Delete Button] --> K[Remove from transactions array]
    K --> E

    L[Page Load] --> M[Read from localStorage]
    M --> N[Populate transactions array]
    N --> F
```

---

## Components and Interfaces

### Input Form (`#transaction-form`)

Responsible for collecting and validating user input.

Fields:
- `#item-name` — text input, required
- `#amount` — number input, required, must be > 0
- `#category` — select with options: `Food`, `Transport`, `Fun`

Behavior:
- On submit: validate all fields, show inline error messages if invalid, otherwise call `addTransaction(name, amount, category)`
- On success: reset form fields to defaults

### Transaction List (`#transaction-list`)

Renders all transactions as list items.

Each item displays:
- Item name
- Amount (formatted as currency)
- Category badge
- Delete button (`data-id` attribute holds transaction ID)

Scrollable via CSS `overflow-y: auto` with a fixed max-height.

### Balance Display (`#balance`)

Shows the sum of all transaction amounts. Updates on every add/delete.

### Pie Chart (`#spending-chart`)

Rendered using **Chart.js** loaded from CDN. Displays one segment per category with at least one transaction. Shows a placeholder/empty state when no transactions exist.

---

## Data Models

### Transaction

```js
{
  id: string,        // crypto.randomUUID() or Date.now().toString()
  name: string,      // item name, non-empty
  amount: number,    // positive number
  category: string   // "Food" | "Transport" | "Fun"
}
```

### App State (in-memory)

```js
let transactions = []; // Transaction[]
```

### localStorage Schema

Key: `"expense-transactions"`  
Value: JSON-serialized `Transaction[]`

```js
// Write
localStorage.setItem("expense-transactions", JSON.stringify(transactions));

// Read
const stored = localStorage.getItem("expense-transactions");
transactions = stored ? JSON.parse(stored) : [];
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Transaction addition round-trip

*For any* valid transaction (non-empty name, positive amount, valid category), after adding it to the app, reading back from `localStorage` and parsing should yield an array that contains a transaction with the same name, amount, and category.

**Validates: Requirements 1.2, 5.1**

---

### Property 2: Whitespace/empty inputs are rejected

*For any* form submission where at least one field (name or amount) is empty or composed entirely of whitespace, the transaction list length SHALL remain unchanged and no write to `localStorage` SHALL occur.

**Validates: Requirements 1.3**

---

### Property 3: Non-positive amounts are rejected

*For any* form submission where the amount is zero or negative, the transaction list length SHALL remain unchanged and no write to `localStorage` SHALL occur.

**Validates: Requirements 1.4**

---

### Property 4: Balance equals sum of amounts

*For any* collection of transactions, the displayed balance SHALL equal the arithmetic sum of all transaction amounts in that collection.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

---

### Property 5: Delete removes transaction and updates storage

*For any* transaction that exists in the list, after deleting it, the transaction SHALL no longer appear in the in-memory array or in the `localStorage` serialization, and the balance SHALL reflect the updated sum.

**Validates: Requirements 2.4, 3.3, 5.2**

---

### Property 6: Chart category totals match transaction data

*For any* collection of transactions, the sum of amounts per category used to render the chart SHALL equal the sum of all transaction amounts for that category in the in-memory array.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 7: Page load restores full state

*For any* serialized transaction list written to `localStorage`, loading the app SHALL restore the in-memory array to an equivalent list, and the balance and chart SHALL reflect that restored state.

**Validates: Requirements 5.3**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Empty name field on submit | Inline error: "Item name is required" |
| Empty amount field on submit | Inline error: "Amount is required" |
| Non-positive amount on submit | Inline error: "Amount must be a positive number" |
| `localStorage` read returns null | Default to empty array `[]` |
| `localStorage` parse error (corrupted data) | Catch JSON.parse exception, default to `[]`, optionally clear the bad key |
| Chart.js CDN fails to load | Chart container shows a fallback text message |

---

## Testing Strategy

This feature is a client-side UI application with pure data transformation logic (validation, balance calculation, category aggregation, serialization). PBT applies to the pure logic layer; UI rendering is covered by example-based tests.

### Unit Tests (example-based)

Focus on concrete scenarios and edge cases:

- Form renders with correct fields and default values
- Submitting a valid transaction adds it to the list and resets the form
- Submitting with an empty name shows the correct error message
- Submitting with amount = 0 shows the correct error message
- Submitting with amount = -5 shows the correct error message
- Deleting a transaction removes it from the list
- Balance displays "0" when no transactions exist
- Chart shows placeholder when no transactions exist
- Page load with no `localStorage` key renders empty state
- Page load with stored transactions restores list, balance, and chart

### Property-Based Tests

Use **fast-check** (JavaScript PBT library) loaded via CDN or npm for test execution.

Each property test runs a minimum of **100 iterations**.

Tag format: `// Feature: expense-budget-visualizer, Property N: <property text>`

| Property | Test Description |
|---|---|
| Property 1 | For any valid transaction, serialize → deserialize round-trip preserves all fields |
| Property 2 | For any empty/whitespace name or amount, `validateTransaction()` returns an error and list is unchanged |
| Property 3 | For any non-positive amount, `validateTransaction()` returns an error and list is unchanged |
| Property 4 | For any array of transactions, `computeBalance(transactions)` equals `transactions.reduce((s, t) => s + t.amount, 0)` |
| Property 5 | For any transaction in the list, after `deleteTransaction(id)`, the array does not contain that id and balance is updated |
| Property 6 | For any array of transactions, `computeCategoryTotals(transactions)` for each category equals the filtered sum |
| Property 7 | For any transaction array, `saveToStorage` then `loadFromStorage` returns an equivalent array |

### Integration Tests

- App loads in Chrome, Firefox, Edge, Safari (manual smoke test)
- Chart.js CDN loads and renders without errors
- `localStorage` persists across page reload in a real browser

### Notes on PBT Applicability

Properties 1–7 all test **pure functions** (`validateTransaction`, `computeBalance`, `computeCategoryTotals`, `saveToStorage`/`loadFromStorage`). These are cheap to run 100+ times and input variation meaningfully exercises edge cases (e.g., floating-point amounts, unicode names, large transaction counts). UI rendering and responsive layout are not covered by PBT — those use snapshot/example tests.
