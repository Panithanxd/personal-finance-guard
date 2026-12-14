import { describe, expect, it } from 'vitest';
import type { AppState } from '../types/finance';
import {
  billAmountFor,
  calculateBudgetSummary,
  calculateSavingsStreak,
  checkExpenseGuardrail,
} from './budgetEngine';
import { DEFAULT_CATEGORIES } from './storage';

function makeBaseState(overrides?: Partial<AppState>): AppState {
  return {
    version: 1,
    savingsGoal: { mode: 'fixed', value: 5000 },
    categories: DEFAULT_CATEGORIES,
    transactions: [
      {
        id: 'inc-1',
        type: 'income',
        amount: 30000,
        categoryId: 'salary',
        date: '2026-12-01',
        note: 'Salary',
        createdAt: '2026-12-01T09:00:00Z',
      },
    ],
    fixedBills: [
      {
        id: 'bill-1',
        name: 'Rent',
        amount: 5000,
        dueDay: 5,
        paidMonths: ['2026-12'],
      },
    ],
    ...overrides,
  };
}

describe('budgetEngine', () => {
  it('calculates Pay-Yourself-First locked savings and daily allowance correctly', () => {
    const state = makeBaseState();
    // Income 30,000 - Savings 5,000 - Bills 5,000 = 20,000 spendable pool
    // Reference date: 2026-12-12 -> 31 - 12 + 1 = 20 remaining days
    // Daily allowance = 20,000 / 20 = 1,000
    const summary = calculateBudgetSummary(state, '2026-12-12');
    expect(summary.totalIncome).toBe(30000);
    expect(summary.lockedSavings).toBe(5000);
    expect(summary.totalFixedBills).toBe(5000);
    expect(summary.spendablePool).toBe(20000);
    expect(summary.remainingDays).toBe(20);
    expect(summary.dailyAllowanceToday).toBe(1000);
    expect(summary.todayRemaining).toBe(1000);
    expect(summary.dailyStatus).toBe('safe');
  });

  it('supports percentage-based savings goal', () => {
    const state = makeBaseState({
      savingsGoal: { mode: 'percent', value: 20 },
    });
    const summary = calculateBudgetSummary(state, '2026-12-12');
    expect(summary.lockedSavings).toBe(6000); // 20% of 30,000
    expect(summary.spendablePool).toBe(19000);
  });

  it('self-corrects daily allowance after overspending on a previous day', () => {
    const state = makeBaseState({
      transactions: [
        {
          id: 'inc-1',
          type: 'income',
          amount: 30000,
          categoryId: 'salary',
          date: '2026-12-01',
          note: 'Salary',
          createdAt: '2026-12-01T09:00:00Z',
        },
        {
          id: 'exp-1',
          type: 'expense',
          amount: 2000,
          categoryId: 'food',
          date: '2026-12-11',
          note: 'Big dinner',
          createdAt: '2026-12-11T19:00:00Z',
        },
      ],
    });
    // Spendable pool = 20,000, spent before today = 2,000 -> remainingPoolBeforeToday = 18,000
    // Remaining days on Dec 12 = 20 -> dailyAllowanceToday = 900
    const summary = calculateBudgetSummary(state, '2026-12-12');
    expect(summary.spentBeforeToday).toBe(2000);
    expect(summary.dailyAllowanceToday).toBe(900);
  });

  it('triggers freeze status when today spending exceeds daily allowance', () => {
    const state = makeBaseState({
      transactions: [
        {
          id: 'inc-1',
          type: 'income',
          amount: 30000,
          categoryId: 'salary',
          date: '2026-12-01',
          note: 'Salary',
          createdAt: '2026-12-01T09:00:00Z',
        },
        {
          id: 'exp-today',
          type: 'expense',
          amount: 1200,
          categoryId: 'shopping',
          date: '2026-12-12',
          note: 'Shoes',
          createdAt: '2026-12-12T10:00:00Z',
        },
      ],
    });
    const summary = calculateBudgetSummary(state, '2026-12-12');
    expect(summary.todayRemaining).toBe(-200);
    expect(summary.dailyStatus).toBe('freeze');
  });

  it('detects both daily and category guardrail violations before saving', () => {
    const state = makeBaseState({
      transactions: [
        {
          id: 'inc-1',
          type: 'income',
          amount: 30000,
          categoryId: 'salary',
          date: '2026-12-01',
          note: 'Salary',
          createdAt: '2026-12-01T09:00:00Z',
        },
        {
          id: 'exp-coffee',
          type: 'expense',
          amount: 1400,
          categoryId: 'coffee', // cap is 1500
          date: '2026-12-10',
          note: 'Coffee beans',
          createdAt: '2026-12-10T10:00:00Z',
        },
      ],
    });

    const check = checkExpenseGuardrail(state, 1100, 'coffee', '2026-12-12', '2026-12-12');
    expect(check.exceedsDaily).toBe(true);
    expect(check.exceedsCategory).toBe(true);
    expect(check.categoryOverflowAmount).toBe(1000); // 1400 + 1100 - 1500
  });

  it('calculates savings streak across consecutive months', () => {
    const state = makeBaseState({
      transactions: [
        {
          id: 'inc-nov',
          type: 'income',
          amount: 30000,
          categoryId: 'salary',
          date: '2026-11-01',
          note: 'Nov Salary',
          createdAt: '2026-11-01T09:00:00Z',
        },
        {
          id: 'inc-dec',
          type: 'income',
          amount: 30000,
          categoryId: 'salary',
          date: '2026-12-01',
          note: 'Dec Salary',
          createdAt: '2026-12-01T09:00:00Z',
        },
      ],
    });
    expect(calculateSavingsStreak(state, '2026-12-14')).toBe(2);
  });
});

describe('variable bills and cash on hand', () => {
  const water = {
    id: 'w',
    name: 'ค่าน้ำ',
    amount: 200,
    dueDay: 30,
    paidMonths: ['2026-10', '2026-11'],
    variable: true,
    actualAmounts: { '2026-10': 150, '2026-11': 250 },
  };

  it('uses the average of past real amounts until this month is paid', () => {
    expect(billAmountFor(water, '2026-12')).toBe(200);
    expect(billAmountFor({ ...water, actualAmounts: { '2026-11': 300 } }, '2026-12')).toBe(300);
    expect(billAmountFor({ ...water, variable: true, actualAmounts: {} }, '2026-12')).toBe(200);
  });

  it('takes the real amount off cash on hand once the bill is ticked', () => {
    const unpaid = makeBaseState({
      fixedBills: [{ ...water, paidMonths: [], actualAmounts: {} }],
    });
    expect(calculateBudgetSummary(unpaid, '2026-12-12').cashOnHand).toBe(30000);

    const paid = makeBaseState({
      fixedBills: [{ ...water, paidMonths: ['2026-12'], actualAmounts: { '2026-12': 180 } }],
    });
    const s = calculateBudgetSummary(paid, '2026-12-12');
    expect(s.paidFixedBills).toBe(180);
    expect(s.cashOnHand).toBe(30000 - 180);
  });
});
