import type { AppState, Category, FixedBill, Transaction } from '../types/finance';
import { formatMonthKey, getTodayString } from './budgetEngine';

const STORAGE_KEY = 'pfg_state_v1';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'food', name: 'อาหาร', icon: '🍽️', color: '#f97316', monthlyCap: 6000 },
  { id: 'coffee', name: 'กาแฟ/เครื่องดื่ม', icon: '☕', color: '#8b5cf6', monthlyCap: 1500 },
  { id: 'transport', name: 'เดินทาง', icon: '🚆', color: '#0ea5e9', monthlyCap: 2500 },
  { id: 'shopping', name: 'ช้อปปิ้ง', icon: '🛍️', color: '#ec4899', monthlyCap: 2000 },
  { id: 'health', name: 'สุขภาพ/ส่วนตัว', icon: '💊', color: '#10b981', monthlyCap: 1500 },
  { id: 'other', name: 'อื่นๆ', icon: '📦', color: '#64748b', monthlyCap: 1000 },
];

export const INCOME_CATEGORIES = [
  { id: 'salary', name: 'เงินเดือน', icon: '💼' },
  { id: 'freelance', name: 'รายได้เสริม/ฟรีแลนซ์', icon: '💻' },
  { id: 'bonus', name: 'โบนัส/ปันผล', icon: '🎁' },
  { id: 'other_income', name: 'รายรับอื่นๆ', icon: '💰' },
];

export function createInitialState(): AppState {
  return {
    version: 1,
    savingsGoal: {
      mode: 'percent',
      value: 20,
    },
    categories: DEFAULT_CATEGORIES,
    transactions: [],
    fixedBills: [],
  };
}

export function createDemoState(referenceDate: string = getTodayString()): AppState {
  const monthKey = formatMonthKey(referenceDate);
  const [y, m, d] = referenceDate.split('-').map(Number);
  const prevMonthDate = new Date(y, m - 2, 1);
  const prevMonthKey = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const dayStr = (day: number) => `${monthKey}-${String(Math.min(day, d)).padStart(2, '0')}`;

  const transactions: Transaction[] = [
    {
      id: 'demo-inc-prev',
      type: 'income',
      amount: 35000,
      categoryId: 'salary',
      date: `${prevMonthKey}-01`,
      note: 'เงินเดือนเดือนก่อน',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-exp-prev-1',
      type: 'expense',
      amount: 8200,
      categoryId: 'food',
      date: `${prevMonthKey}-15`,
      note: 'ค่าอาหารรวมเดือนก่อน',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-inc-1',
      type: 'income',
      amount: 35000,
      categoryId: 'salary',
      date: `${monthKey}-01`,
      note: 'เงินเดือนประจำ',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-exp-1',
      type: 'expense',
      amount: 180,
      categoryId: 'food',
      date: dayStr(Math.max(1, d - 2)),
      note: 'ข้าวเที่ยง + น้ำ',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-exp-2',
      type: 'expense',
      amount: 95,
      categoryId: 'coffee',
      date: dayStr(Math.max(1, d - 1)),
      note: 'อเมริกาโน่เย็น',
      createdAt: new Date().toISOString(),
    },
    {
      id: 'demo-exp-3',
      type: 'expense',
      amount: 120,
      categoryId: 'transport',
      date: referenceDate,
      note: 'ค่ารถไฟฟ้า',
      createdAt: new Date().toISOString(),
    },
  ];

  const fixedBills: FixedBill[] = [
    {
      id: 'bill-rent',
      name: 'ค่าเช่าห้อง / คอนโด',
      amount: 7500,
      dueDay: 5,
      paidMonths: [prevMonthKey, monthKey],
    },
    {
      id: 'bill-net',
      name: 'ค่าอินเทอร์เน็ต + มือถือ',
      amount: 899,
      dueDay: 15,
      paidMonths: [prevMonthKey],
    },
  ];

  return {
    version: 1,
    savingsGoal: {
      mode: 'percent',
      value: 20,
    },
    categories: DEFAULT_CATEGORIES,
    transactions,
    fixedBills,
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as unknown;
    if (isValidAppState(parsed)) {
      return parsed;
    }
    return createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors silently or handle via UI
  }
}

export function isValidAppState(data: unknown): data is AppState {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  if (obj.version !== 1) return false;
  if (!obj.savingsGoal || typeof obj.savingsGoal !== 'object') return false;
  if (!Array.isArray(obj.categories)) return false;
  if (!Array.isArray(obj.transactions)) return false;
  if (!Array.isArray(obj.fixedBills)) return false;
  return true;
}

export function exportStateAsJSON(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `finance-guard-backup-${getTodayString()}.json`);
}

export function exportTransactionsAsCSV(state: AppState): void {
  const catMap = new Map<string, string>();
  for (const c of state.categories) catMap.set(c.id, c.name);
  for (const c of INCOME_CATEGORIES) catMap.set(c.id, c.name);

  const header = ['วันที่', 'ประเภท', 'หมวดหมู่', 'จำนวนเงิน (บาท)', 'รายละเอียด', 'สถานะงบ', 'เหตุผลเกินงบ'];
  const rows = state.transactions
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((t) => [
      t.date,
      t.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      catMap.get(t.categoryId) ?? t.categoryId,
      String(t.amount),
      `"${(t.note || '').replace(/"/g, '""')}"`,
      t.overBudget ? 'เกินงบ' : 'ปกติ',
      `"${(t.overBudgetReason || '').replace(/"/g, '""')}"`,
    ]);

  const csvContent = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, `finance-transactions-${getTodayString()}.csv`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
