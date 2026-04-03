# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a single-page client-side app with plain HTML, CSS, and Vanilla JavaScript. Follows unidirectional data flow: user action → state mutation → localStorage write → UI re-render. Three files total: `index.html`, `css/styles.css`, `js/app.js`.

## Tasks

- [x] 1. Set up project structure and HTML skeleton
  - Create `index.html` with semantic markup: header (balance display), form section, transaction list section, chart canvas
  - Add Chart.js CDN script tag
  - Link `css/styles.css` and `js/app.js`
  - Include `#transaction-form`, `#item-name`, `#amount`, `#category`, `#balance`, `#transaction-list`, `#spending-chart` IDs
  - _Requirements: 7.3, 7.5_

- [x] 2. Implement base CSS layout and responsive styles
  - Create `css/styles.css` with mobile-first responsive layout (320px–1440px)
  - Style form, transaction list (scrollable, max-height, overflow-y: auto), balance display, chart container
  - Minimum 14px body font size, touch-friendly tap targets
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 3. Implement core data functions in `js/app.js`
  - Define `transactions` array as in-memory state
  - Implement `loadFromStorage()` — reads and JSON-parses from `localStorage`, defaults to `[]` on null or parse error
  - Implement `saveToStorage()` — JSON-serializes `transactions` and writes to `localStorage`
  - Implement `computeBalance(transactions)` — returns sum of all amounts
  - Implement `computeCategoryTotals(transactions)` — returns object with per-category sums
  - Implement `validateTransaction(name, amount)` — returns error messages for empty/whitespace fields and non-positive amounts
  - _Requirements: 3.1, 5.1, 5.2, 5.3_

  - [ ]* 3.1 Write property test for round-trip serialization (Property 1)
    - **Property 1: Transaction addition round-trip**
    - **Validates: Requirements 1.2, 5.1**

  - [ ]* 3.2 Write property test for validation rejects empty/whitespace (Property 2)
    - **Property 2: Whitespace/empty inputs are rejected**
    - **Validates: Requirements 1.3**

  - [ ]* 3.3 Write property test for validation rejects non-positive amounts (Property 3)
    - **Property 3: Non-positive amounts are rejected**
    - **Validates: Requirements 1.4**

  - [ ]* 3.4 Write property test for balance equals sum (Property 4)
    - **Property 4: Balance equals sum of amounts**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

  - [ ]* 3.5 Write property test for category totals match transaction data (Property 6)
    - **Property 6: Chart category totals match transaction data**
    - **Validates: Requirements 4.1, 4.2, 4.3**

  - [ ]* 3.6 Write property test for storage round-trip (Property 7)
    - **Property 7: Page load restores full state**
    - **Validates: Requirements 5.3**

- [x] 4. Implement UI render functions
  - Implement `renderBalance()` — reads `computeBalance(transactions)` and updates `#balance` text
  - Implement `renderTransactionList()` — clears and rebuilds `#transaction-list` items; each item shows name, amount, category badge, delete button with `data-id`
  - Implement `renderChart()` — builds Chart.js pie chart from `computeCategoryTotals(transactions)`; shows placeholder text if no transactions; destroys and recreates chart instance on each call
  - Implement `renderAll()` — calls all three render functions
  - _Requirements: 2.1, 2.3, 3.1, 4.1, 4.4, 4.5_

- [x] 5. Implement transaction add and delete logic
  - Implement `addTransaction(name, amount, category)` — pushes new transaction object (with `crypto.randomUUID()` id) to `transactions`, calls `saveToStorage()`, calls `renderAll()`
  - Implement `deleteTransaction(id)` — filters `transactions` by id, calls `saveToStorage()`, calls `renderAll()`
  - Wire form `submit` event: call `validateTransaction`, show inline errors or call `addTransaction` and reset form
  - Wire `#transaction-list` click event (delegated): detect delete button clicks by `data-id`, call `deleteTransaction`
  - _Requirements: 1.2, 1.3, 1.4, 1.5, 2.4, 3.2, 3.3, 5.1, 5.2_

  - [ ]* 5.1 Write property test for delete removes transaction and updates storage (Property 5)
    - **Property 5: Delete removes transaction and updates storage**
    - **Validates: Requirements 2.4, 3.3, 5.2**

- [x] 6. Implement page load initialization
  - On `DOMContentLoaded`: call `loadFromStorage()` to populate `transactions`, then call `renderAll()`
  - Handle Chart.js CDN load failure: wrap chart init in try/catch, show fallback text in chart container if Chart is undefined
  - _Requirements: 2.2, 3.1, 4.4, 5.3_

- [x] 7. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.
  - Verify: add transaction → list updates, balance updates, chart updates
  - Verify: delete transaction → list updates, balance updates, chart updates
  - Verify: page reload → state restored from localStorage
  - Verify: empty/invalid form submissions show correct inline errors and do not add transactions

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties defined in the design document
