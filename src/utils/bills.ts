import type { FixedBill } from '../types/finance';
import { formatMonthKey, getDaysInMonth, getTodayString } from './budgetEngine';

export type BillStatus = 'paid' | 'overdue' | 'today' | 'soon' | 'later';

export const STATUS_STYLE: Record<BillStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-700',
  overdue: 'bg-rose-100 text-rose-700',
  today: 'bg-rose-600 text-white',
  soon: 'bg-amber-100 text-amber-800',
  later: 'bg-slate-100 text-slate-600',
};

// วันครบกำหนดจริงของเดือนนั้น (เช่น ตั้งวันที่ 31 แต่เดือนมี 30 วัน → 30)
export function effectiveDueDay(bill: FixedBill, month: string): number {
  const [y, m] = month.split('-').map(Number);
  return Math.min(bill.dueDay, getDaysInMonth(y, m));
}

export function billStatus(bill: FixedBill, month: string): { status: BillStatus; label: string } {
  if (bill.paidMonths.includes(month)) return { status: 'paid', label: 'จ่ายแล้ว' };
  const today = getTodayString();
  const thisMonth = formatMonthKey(today);
  if (month < thisMonth) return { status: 'overdue', label: 'ค้างจ่าย' };
  if (month > thisMonth) return { status: 'later', label: 'ยังไม่ถึง' };
  const d = Number(today.slice(8, 10));
  const due = effectiveDueDay(bill, month);
  if (due < d) return { status: 'overdue', label: `เลยกำหนด ${d - due} วัน` };
  if (due === d) return { status: 'today', label: 'ครบกำหนดวันนี้' };
  if (due - d <= 3) return { status: 'soon', label: `อีก ${due - d} วัน` };
  return { status: 'later', label: `อีก ${due - d} วัน` };
}
