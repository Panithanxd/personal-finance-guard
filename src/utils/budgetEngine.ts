import type {
  AppState,
  BudgetSummary,
  CategoryUsage,
  DailyStatus,
  FixedBill,
  GuardrailCheck,
} from '../types/finance';

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

export function formatMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getTodayString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calculateBudgetSummary(
  state: AppState,
  referenceDate: string = getTodayString()
): BudgetSummary {
  const monthKey = formatMonthKey(referenceDate);
  const [yearStr, monthStr, dayStr] = referenceDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const currentDay = Number(dayStr);
  const daysInMonth = getDaysInMonth(year, month);
  const remainingDays = Math.max(1, daysInMonth - currentDay + 1);

  const monthTransactions = state.transactions.filter(
    (t) => formatMonthKey(t.date) === monthKey
  );

  const totalIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const lockedSavings =
    state.savingsGoal.mode === 'fixed'
      ? Math.max(0, state.savingsGoal.value)
      : Math.round((totalIncome * Math.max(0, Math.min(100, state.savingsGoal.value))) / 100);

  const totalFixedBills = state.fixedBills.reduce((sum, b) => sum + billAmountFor(b, monthKey), 0);
  const paidFixedBills = state.fixedBills
    .filter((b) => b.paidMonths.includes(monthKey))
    .reduce((sum, b) => sum + billAmountFor(b, monthKey), 0);

  const spendablePool = Math.max(0, totalIncome - lockedSavings - totalFixedBills);

  const expenseTransactions = monthTransactions.filter((t) => t.type === 'expense');

  const spentBeforeToday = expenseTransactions
    .filter((t) => t.date < referenceDate)
    .reduce((sum, t) => sum + t.amount, 0);

  const spentToday = expenseTransactions
    .filter((t) => t.date === referenceDate)
    .reduce((sum, t) => sum + t.amount, 0);

  const totalVariableExpenses = expenseTransactions.reduce(
    (sum, t) => sum + t.amount,
    0
  );

  const remainingPoolBeforeToday = spendablePool - spentBeforeToday;
  const dailyAllowanceToday = Math.max(
    0,
    Math.floor(remainingPoolBeforeToday / remainingDays)
  );
  const todayRemaining = dailyAllowanceToday - spentToday;
  const remainingPool = spendablePool - totalVariableExpenses;

  let dailyStatus: DailyStatus = 'safe';
  if (todayRemaining < 0 || (dailyAllowanceToday === 0 && spentToday >= 0 && spendablePool > 0 && remainingPool <= 0)) {
    dailyStatus = 'freeze';
  } else if (dailyAllowanceToday > 0 && todayRemaining <= dailyAllowanceToday * 0.25) {
    dailyStatus = 'caution';
  }

  const projectedSavings = Math.max(
    0,
    totalIncome - totalFixedBills - totalVariableExpenses
  );

  const categoryUsages: CategoryUsage[] = state.categories.map((category) => {
    const spent = expenseTransactions
      .filter((t) => t.categoryId === category.id)
      .reduce((sum, t) => sum + t.amount, 0);
    const cap = category.monthlyCap;
    const percent = cap > 0 ? Math.round((spent / cap) * 100) : 0;
    let status: CategoryUsage['status'] = 'safe';
    if (cap > 0 && spent >= cap) {
      status = 'over';
    } else if (cap > 0 && percent >= 75) {
      status = 'caution';
    }
    return { category, spent, cap, percent, status };
  });

  return {
    monthKey,
    totalIncome,
    lockedSavings,
    totalFixedBills,
    paidFixedBills,
    spendablePool,
    spentBeforeToday,
    spentToday,
    totalVariableExpenses,
    cashOnHand: totalIncome - paidFixedBills - totalVariableExpenses,
    remainingPool,
    dailyAllowanceToday,
    todayRemaining,
    dailyStatus,
    daysInMonth,
    currentDay,
    remainingDays,
    projectedSavings,
    categoryUsages,
  };
}

export function checkExpenseGuardrail(
  state: AppState,
  amount: number,
  categoryId: string,
  date: string,
  referenceDate: string = getTodayString()
): GuardrailCheck {
  const summary = calculateBudgetSummary(state, referenceDate);

  let exceedsDaily = false;
  let dailyOverflowAmount = 0;

  if (date === referenceDate) {
    const projectedTodayRemaining = summary.todayRemaining - amount;
    if (projectedTodayRemaining < 0) {
      exceedsDaily = true;
      dailyOverflowAmount = Math.abs(projectedTodayRemaining);
    }
  }

  const catUsage = summary.categoryUsages.find((u) => u.category.id === categoryId);
  let exceedsCategory = false;
  let categoryOverflowAmount = 0;

  if (catUsage && catUsage.cap > 0 && formatMonthKey(date) === summary.monthKey) {
    const projectedCatSpent = catUsage.spent + amount;
    if (projectedCatSpent > catUsage.cap) {
      exceedsCategory = true;
      categoryOverflowAmount = projectedCatSpent - catUsage.cap;
    }
  }

  return {
    exceedsDaily,
    exceedsCategory,
    dailyOverflowAmount,
    categoryOverflowAmount,
    categoryName: catUsage?.category.name,
  };
}

export function calculateSavingsStreak(state: AppState, referenceDate: string = getTodayString()): number {
  const currentMonth = formatMonthKey(referenceDate);
  const monthKeys = Array.from(
    new Set(state.transactions.map((t) => formatMonthKey(t.date)))
  )
    .filter((m) => m <= currentMonth)
    .sort()
    .reverse();

  let streak = 0;
  for (const mKey of monthKeys) {
    const [y, m] = mKey.split('-').map(Number);
    const lastDay = `${mKey}-${String(getDaysInMonth(y, m)).padStart(2, '0')}`;
    const summary = calculateBudgetSummary(state, lastDay);
    if (summary.totalIncome > 0 && summary.projectedSavings >= summary.lockedSavings) {
      streak += 1;
    } else if (mKey !== currentMonth) {
      break;
    }
  }
  return streak;
}

export function formatTHB(amount: number): string {
  return new Intl.NumberFormat('th-TH', {
    style: 'currency',
    currency: 'THB',
    maximumFractionDigits: 0,
  }).format(amount);
}

// ยอดบิลของเดือนนั้น: ถ้าจ่ายแล้วใช้ยอดจริง, บิลยอดไม่แน่นอนที่ยังไม่จ่าย
// ใช้ค่าเฉลี่ยยอดจริง 3 เดือนล่าสุด (ถ้ามี) ไม่งั้นใช้ยอดที่กันไว้
export function billAmountFor(bill: FixedBill, monthKey: string): number {
  const actual = bill.actualAmounts?.[monthKey];
  if (actual !== undefined) return actual;
  if (bill.variable) {
    const past = Object.entries(bill.actualAmounts ?? {})
      .filter(([m]) => m < monthKey)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 3)
      .map(([, v]) => v);
    if (past.length > 0) return Math.round(past.reduce((a, b) => a + b, 0) / past.length);
  }
  return bill.amount;
}
