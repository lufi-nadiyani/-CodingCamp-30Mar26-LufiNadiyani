# Requirements Document

## Introduction

The Expense & Budget Visualizer is a mobile-friendly, client-side web application that helps users track daily spending. It provides an input form for logging transactions, a scrollable transaction history, a live total balance display, and a pie chart showing spending distribution by category. All data is persisted in the browser's Local Storage. The app is built with plain HTML, CSS, and Vanilla JavaScript — no frameworks or backend required.

## Glossary

- **App**: The Expense & Budget Visualizer web application
- **Transaction**: A single spending record consisting of an item name, amount, and category
- **Category**: One of three predefined spending types — Food, Transport, or Fun
- **Balance**: The sum of all transaction amounts currently stored
- **Transaction_List**: The scrollable UI component displaying all stored transactions
- **Input_Form**: The UI form used to enter and submit new transactions
- **Chart**: The pie chart visualizing spending distribution by category
- **Local_Storage**: The browser's built-in client-side key-value storage API

---

## Requirements

### Requirement 1: Transaction Input

**User Story:** As a user, I want to enter a transaction with a name, amount, and category, so that I can log my spending.

#### Acceptance Criteria

1. THE Input_Form SHALL provide a text field for item name, a numeric field for amount, and a dropdown selector with options Food, Transport, and Fun.
2. WHEN the user submits the Input_Form with all fields filled and a valid positive amount, THE App SHALL add the transaction to the Transaction_List and persist it to Local_Storage.
3. IF the user submits the Input_Form with one or more empty fields, THEN THE Input_Form SHALL display a validation error message indicating which fields are missing.
4. IF the user submits the Input_Form with an amount that is not a positive number, THEN THE Input_Form SHALL display a validation error message stating the amount must be a positive number.
5. WHEN a transaction is successfully submitted, THE Input_Form SHALL reset all fields to their default empty state.

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see all my transactions in a scrollable list, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each transaction's item name, amount, and category.
2. WHILE transactions exist in Local_Storage, THE Transaction_List SHALL display all stored transactions on page load.
3. THE Transaction_List SHALL be scrollable when the number of transactions exceeds the visible area.
4. WHEN the user activates the delete control on a transaction, THE App SHALL remove that transaction from the Transaction_List and from Local_Storage.

---

### Requirement 3: Total Balance

**User Story:** As a user, I want to see my total spending balance at the top of the page, so that I always know how much I have spent in total.

#### Acceptance Criteria

1. THE App SHALL display the total balance as the sum of all transaction amounts at the top of the page.
2. WHEN a transaction is added, THE App SHALL update the displayed balance to reflect the new total without requiring a page reload.
3. WHEN a transaction is deleted, THE App SHALL update the displayed balance to reflect the new total without requiring a page reload.
4. WHILE no transactions exist, THE App SHALL display a balance of 0.

---

### Requirement 4: Spending Chart

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL display spending distribution as a pie chart with one segment per category that has at least one transaction.
2. WHEN a transaction is added, THE Chart SHALL update automatically to reflect the new category totals without requiring a page reload.
3. WHEN a transaction is deleted, THE Chart SHALL update automatically to reflect the revised category totals without requiring a page reload.
4. WHILE no transactions exist, THE Chart SHALL display an empty or placeholder state.
5. THE Chart SHALL use visually distinct colors for each category segment.

---

### Requirement 5: Data Persistence

**User Story:** As a user, I want my transactions to be saved between sessions, so that I do not lose my data when I close or refresh the browser.

#### Acceptance Criteria

1. WHEN a transaction is added, THE App SHALL write the updated transaction list to Local_Storage.
2. WHEN a transaction is deleted, THE App SHALL write the updated transaction list to Local_Storage.
3. WHEN the App is loaded, THE App SHALL read all transactions from Local_Storage and restore the Transaction_List, Balance, and Chart to their last saved state.

---

### Requirement 6: Mobile-Friendly Layout

**User Story:** As a user, I want the app to work well on my phone, so that I can track spending on the go.

#### Acceptance Criteria

1. THE App SHALL use a responsive layout that adapts to screen widths from 320px to 1440px.
2. THE Input_Form, Transaction_List, and Chart SHALL each be fully usable on a touch-based mobile device without horizontal scrolling.
3. THE App SHALL use readable typography with a minimum font size of 14px for body text.

---

### Requirement 7: Technical Constraints

**User Story:** As a developer, I want the app built with plain web technologies, so that it requires no build tools, frameworks, or server.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no frontend frameworks.
2. THE App SHALL load and run correctly in the latest stable versions of Chrome, Firefox, Edge, and Safari without polyfills or transpilation.
3. THE App SHALL consist of exactly one HTML file, one CSS file inside a `css/` directory, and one JavaScript file inside a `js/` directory.
4. THE App SHALL use no backend server and require no installation steps beyond opening the HTML file in a browser.
5. WHERE a charting library is used, THE App SHALL load it from a CDN with no local build step required.
