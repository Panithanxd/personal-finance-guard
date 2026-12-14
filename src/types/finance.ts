export type TransactionType = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  monthlyCap: number; // 0 means no cap
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  note: string;
  overBudget?: boolean;
  overBudgetReason?: string;
  createdAt: string;
}

export interface FixedBill {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // 1-31
  paidMonths: string[]; // ['2026-12', ...]
  variable?: boolean; // ยอดไม่แน่นอน เช่น ค่าน้ำ ค่าไฟ: amount = ยอดกันไว้ก่อน
  actualAmounts?: Record<string, number>; // ยอดจริงที่จ่าย แยกตามเดือน
}

export interface SavingsGoal {
  mode: 'fixed' | 'percent';
  value: number; // THB if fixed, 0-100 if percent
}

export interface AppState {
  version: 1;
  savingsGoal: SavingsGoal;
  categories: Category[];
  transactions: Transaction[];
  fixedBills: FixedBill[];
}

export type DailyStatus = 'safe' | 'caution' | 'freeze';

export interface CategoryUsage {
  category: Category;
  spent: number;
  cap: number;
  percent: number;
  status: 'safe' | 'caution' | 'over';
}

export interface BudgetSummary {
  monthKey: string; // YYYY-MM
  totalIncome: number;
  lockedSavings: number;
  totalFixedBills: number;
  paidFixedBills: number;
  spendablePool: number;
  spentBeforeToday: number;
  spentToday: number;
  totalVariableExpenses: number;
  cashOnHand: number; // รายรับ - บิลที่ติ๊กจ่ายแล้ว - รายจ่ายที่บันทึก
  remainingPool: number;
  dailyAllowanceToday: number;
  todayRemaining: number;
  dailyStatus: DailyStatus;
  daysInMonth: number;
  currentDay: number;
  remainingDays: number;
  projectedSavings: number;
  categoryUsages: CategoryUsage[];
}

export interface GuardrailCheck {
  exceedsDaily: boolean;
  exceedsCategory: boolean;
  dailyOverflowAmount: number;
  categoryOverflowAmount: number;
  categoryName?: string;
}
