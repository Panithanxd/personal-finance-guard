import React from 'react';
import { CalendarClock, CheckCircle2, ChevronRight, Circle } from 'lucide-react';
import type { FixedBill } from '../types/finance';
import { billAmountFor, formatMonthKey, formatTHB, getTodayString } from '../utils/budgetEngine';
import { billStatus, effectiveDueDay, STATUS_STYLE } from '../utils/bills';

interface UpcomingBillsProps {
  bills: FixedBill[];
  onTogglePaid: (id: string, monthKey: string) => void;
  onGoBills: () => void;
}

// กล่องบิลที่หน้าภาพรวม: เรียงตามวันที่ต้องจ่าย ติ๊กจ่ายได้ตรงนี้
export const UpcomingBills: React.FC<UpcomingBillsProps> = ({ bills, onTogglePaid, onGoBills }) => {
  const month = formatMonthKey(getTodayString());

  const groups = new Map<number, FixedBill[]>();
  for (const b of bills) {
    const day = effectiveDueDay(b, month);
    groups.set(day, [...(groups.get(day) ?? []), b]);
  }
  const sorted = Array.from(groups.entries()).sort(([a], [b]) => a - b);
  const unpaidTotal = bills
    .filter((b) => !b.paidMonths.includes(month))
    .reduce((s, b) => s + billAmountFor(b, month), 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <CalendarClock className="h-4 w-4 text-indigo-600" />
          บิลที่ต้องจ่ายเดือนนี้
        </h3>
        <button
          type="button"
          onClick={onGoBills}
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
        >
          จัดการบิล
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
      <p className="mt-0.5 text-[11px] text-slate-500">
        {bills.length === 0
          ? 'ยังไม่มีบิล กด "จัดการบิล" เพื่อเพิ่ม'
          : unpaidTotal > 0
            ? `ค้างจ่ายอีก ${formatTHB(unpaidTotal)}`
            : 'จ่ายครบทุกบิลแล้ว'}
      </p>

      <div className="mt-3 space-y-3">
        {sorted.map(([day, items]) => (
          <div key={day} className="flex gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
              {day}
            </span>
            <div className="flex-1 divide-y divide-slate-100 rounded-xl border border-slate-100">
              {items.map((bill) => {
                const isPaid = bill.paidMonths.includes(month);
                const st = billStatus(bill, month);
                const needsActual = Boolean(bill.variable) && !isPaid;
                return (
                  <div key={bill.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                    <button
                      type="button"
                      onClick={() => (needsActual ? onGoBills() : onTogglePaid(bill.id, month))}
                      className="flex min-w-0 items-center gap-2 text-left"
                      title={needsActual ? 'ไปใส่ยอดจริงที่หน้าบิล' : isPaid ? 'ยกเลิกว่าจ่ายแล้ว' : 'ติ๊กว่าจ่ายแล้ว'}
                    >
                      {isPaid ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-slate-300 hover:text-slate-500" />
                      )}
                      <span
                        className={`truncate text-xs font-semibold ${
                          isPaid ? 'text-slate-400 line-through' : 'text-slate-800'
                        }`}
                      >
                        {bill.name}
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[st.status]}`}
                      >
                        {needsActual && st.status !== 'overdue' && st.status !== 'today' ? 'รอยอดจริง' : st.label}
                      </span>
                    </button>
                    <span className={`shrink-0 text-xs font-bold ${isPaid || needsActual ? 'text-slate-400' : 'text-slate-800'}`}>
                      {needsActual ? '~' : ''}
                      {formatTHB(billAmountFor(bill, month))}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
