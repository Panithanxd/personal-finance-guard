# Personal Finance Guard — Design Specification

## 1. Goal
A private, local-first personal finance web application that helps the user record daily income and expenses, enforce monthly savings via "Pay Yourself First", cap category spending, and dynamically adjust daily spending allowances to prevent overspending.

## 2. Architecture
- **Stack**: React 19 + TypeScript + Vite + Tailwind CSS v4 (`@tailwindcss/vite`) + Lucide React + Vitest.
- **Persistence**: Browser `localStorage` under a versioned key (`pfg_state_v1`), with JSON Backup/Restore and CSV Export.
- **Core Separation**:
  - `src/types/finance.ts` — Domain types (`Transaction`, `Category`, `FixedBill`, `SavingsGoal`, `AppState`, `BudgetSummary`).
  - `src/utils/budgetEngine.ts` — Pure functions for Pay-Yourself-First savings lock, fixed bills allocation, self-correcting daily allowance, category cap status, and pre-save over-budget guardrail checks.
  - `src/utils/storage.ts` — LocalStorage persistence, default Thai categories/seed data, JSON export/import validation, and CSV export.
  - `src/components/` — Modular UI components for the 4 main tabs (`DashboardTab`, `TransactionsTab`, `AnalyticsTab`, `SettingsTab`) plus `QuickAddModal` (with strict over-budget confirmation) and `GuardrailBanner`.

## 3. Core Financial Rules
1. **Pay Yourself First**:
   - Savings goal can be `fixed` (THB) or `percent` (% of monthly income).
   - `lockedSavings = mode === 'fixed' ? amount : Math.round((totalIncome * amount) / 100)`.
2. **Fixed Bills**:
   - Monthly recurring bills are reserved upfront from the monthly budget.
3. **Spendable Pool & Dynamic Daily Allowance**:
   - `spendablePool = Math.max(0, totalIncome - lockedSavings - totalFixedBills)`
   - `spentBeforeToday = sum of variable expenses in current month with date < today`
   - `remainingPoolAtStartOfToday = spendablePool - spentBeforeToday`
   - `remainingDaysInMonth = (daysInMonth - currentDayOfMonth + 1)`
   - `dailyAllowanceToday = Math.max(0, remainingPoolAtStartOfToday / remainingDaysInMonth)`
   - `todayRemaining = dailyAllowanceToday - spentToday`
   - If `todayRemaining < 0`, status is `freeze` (Red); if `todayRemaining <= dailyAllowanceToday * 0.25`, status is `caution` (Amber); otherwise `safe` (Emerald).
4. **Over-budget Guardrail**:
   - Before saving an expense, `checkExpenseGuardrail` checks whether the expense exceeds `todayRemaining` or any category's `monthlyCap`.
   - If exceeded, the user must pick or enter a reason in the confirmation step, and the transaction is tagged with `overBudget: true` and `overBudgetReason`.
