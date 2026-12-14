import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  CheckCircle2,
  Circle,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { FixedBill } from '../types/finance';
import {
  billAmountFor,
  formatMonthKey,
  formatTHB,
  getDaysInMonth,
  getTodayString,
} from '../utils/budgetEngine';

export type BillPatch = Partial<Pick<FixedBill, 'name' | 'amount' | 'dueDay' | 'variable'>>;

interface BillsSectionProps {
  bills: FixedBill[];
  month: string; // YYYY-MM ที่กำลังดู
  onAdd: (name: string, amount: number, dueDay: number, variable?: boolean) => void;
  onUpdate: (id: string, patch: BillPatch) => void;
  onDelete: (id: string) => void;
  onTogglePaid: (id: string, monthKey: string, actualAmount?: number) => void;
}

type BillStatus = 'paid' | 'overdue' | 'today' | 'soon' | 'later';

const STATUS_STYLE: Record<BillStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-700',
  overdue: 'bg-rose-100 text-rose-700',
  today: 'bg-rose-600 text-white',
  soon: 'bg-amber-100 text-amber-800',
  later: 'bg-slate-100 text-slate-600',
};

// วันครบกำหนดจริงของเดือนนั้น (เช่น ตั้งวันที่ 31 แต่เดือนมี 30 วัน → 30)
function effectiveDueDay(bill: FixedBill, month: string): number {
  const [y, m] = month.split('-').map(Number);
  return Math.min(bill.dueDay, getDaysInMonth(y, m));
}

function billStatus(bill: FixedBill, month: string): { status: BillStatus; label: string } {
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

export const BillsSection: React.FC<BillsSectionProps> = ({
  bills,
  month,
  onAdd,
  onUpdate,
  onDelete,
  onTogglePaid,
}) => {
  // ฟอร์มเพิ่มบิล
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('5');
  const [variable, setVariable] = useState(false);

  // ยอดจริงที่พิมพ์ไว้ของบิลยอดไม่แน่นอน
  const [actualInput, setActualInput] = useState<Record<string, string>>({});

  // แก้บิล
  const [editId, setEditId] = useState<string | null>(null);
  const [edit, setEdit] = useState({ name: '', amount: '', dueDay: '', variable: false });

  const groups = useMemo(() => {
    const map = new Map<number, FixedBill[]>();
    for (const b of bills) {
      const day = effectiveDueDay(b, month);
      map.set(day, [...(map.get(day) ?? []), b]);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([day, items]) => {
        const total = items.reduce((s, b) => s + billAmountFor(b, month), 0);
        const unpaid = items
          .filter((b) => !b.paidMonths.includes(month))
          .reduce((s, b) => s + billAmountFor(b, month), 0);
        return { day, items, total, unpaid };
      });
  }, [bills, month]);

  const total = groups.reduce((s, g) => s + g.total, 0);
  const unpaid = groups.reduce((s, g) => s + g.unpaid, 0);
  const nextGroup = groups.find((g) => g.unpaid > 0);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    const day = Math.min(31, Math.max(1, Number(dueDay) || 1));
    if (!name.trim()) return;
    if (!variable && !(amt > 0)) return;
    onAdd(name.trim(), Math.max(0, amt || 0), day, variable);
    setName('');
    setAmount('');
    setVariable(false);
  };

  const startEdit = (b: FixedBill) => {
    setEditId(b.id);
    setEdit({ name: b.name, amount: String(b.amount), dueDay: String(b.dueDay), variable: Boolean(b.variable) });
  };

  const saveEdit = () => {
    if (!editId || !edit.name.trim()) return;
    const amt = Math.max(0, Number(edit.amount) || 0);
    if (!edit.variable && amt <= 0) return;
    onUpdate(editId, {
      name: edit.name.trim(),
      amount: amt,
      dueDay: Math.min(31, Math.max(1, Number(edit.dueDay) || 1)),
      variable: edit.variable,
    });
    setEditId(null);
  };

  const payVariable = (b: FixedBill) => {
    const v = Number(actualInput[b.id]);
    if (!(v > 0)) return;
    onTogglePaid(b.id, month, v);
    setActualInput((prev) => ({ ...prev, [b.id]: '' }));
  };

  const payGroup = (items: FixedBill[]) => {
    for (const b of items) {
      if (!b.paidMonths.includes(month) && !b.variable) onTogglePaid(b.id, month);
    }
  };

  const inputCls =
    'rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <CalendarClock className="h-5 w-5 text-indigo-600" />
        บิลประจำเดือน ({month})
      </h3>
      <p className="text-xs text-slate-500">
        เงินค่าบิลถูกกันไว้ตั้งแต่ต้นเดือน พอติ๊กจ่ายแล้วจะหักออกจาก "เงินที่มีตอนนี้"
      </p>

      {/* สรุป */}
      {bills.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <p className="text-[11px] text-slate-500">บิลทั้งเดือน</p>
            <p className="text-base font-bold text-slate-900">{formatTHB(total)}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3">
            <p className="text-[11px] text-emerald-700">จ่ายแล้ว</p>
            <p className="text-base font-bold text-emerald-700">{formatTHB(total - unpaid)}</p>
          </div>
          <div className="rounded-xl bg-rose-50 p-3">
            <p className="text-[11px] text-rose-700">ค้างจ่าย</p>
            <p className="text-base font-bold text-rose-700">{formatTHB(unpaid)}</p>
          </div>
          <div className="rounded-xl bg-indigo-50 p-3">
            <p className="text-[11px] text-indigo-700">รอบถัดไป</p>
            <p className="text-base font-bold text-indigo-700">
              {nextGroup ? `วันที่ ${nextGroup.day} · ${formatTHB(nextGroup.unpaid)}` : 'จ่ายครบแล้ว'}
            </p>
          </div>
        </div>
      )}

      {/* ฟอร์มเพิ่มบิล */}
      <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
        <input
          type="text"
          placeholder="ชื่อบิล เช่น ค่าหอ, ค่าเน็ต, ส่งแม่"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`${inputCls} sm:col-span-5`}
        />
        <input
          type="number"
          min="0"
          placeholder={variable ? 'กันไว้ประมาณ (บาท)' : 'จำนวนเงิน (บาท)'}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className={`${inputCls} sm:col-span-3`}
        />
        <label className="flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 px-3 text-sm text-slate-500 sm:col-span-2">
          วันที่
          <input
            type="number"
            min="1"
            max="31"
            value={dueDay}
            onChange={(e) => setDueDay(e.target.value)}
            className="w-full py-2 text-slate-900 focus:outline-none"
          />
        </label>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 sm:col-span-2"
        >
          <Plus className="h-4 w-4" />
          เพิ่มบิล
        </button>
        <label className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-12">
          <input
            type="checkbox"
            checked={variable}
            onChange={(e) => setVariable(e.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
          ยอดไม่แน่นอน (เช่น ค่าน้ำ ค่าไฟ) — กันเงินไว้ประมาณก่อน พอบิลมาค่อยใส่ยอดจริงตอนกดจ่าย
        </label>
      </form>

      {/* รายการแยกตามวันที่ต้องจ่าย */}
      <div className="mt-5 space-y-4">
        {groups.map((g) => {
          const fixedUnpaid = g.items.filter((b) => !b.paidMonths.includes(month) && !b.variable);
          return (
            <div key={g.day} className="overflow-hidden rounded-xl border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                    {g.day}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-800">จ่ายวันที่ {g.day}</p>
                    <p className="text-[11px] text-slate-500">
                      {g.items.length} รายการ · รวม {formatTHB(g.total)}
                      {g.unpaid > 0 ? ` · ค้าง ${formatTHB(g.unpaid)}` : ' · จ่ายครบ'}
                    </p>
                  </div>
                </div>
                {fixedUnpaid.length > 1 && (
                  <button
                    type="button"
                    onClick={() => payGroup(g.items)}
                    className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    ติ๊กจ่ายทั้งวัน
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-100">
                {g.items.map((bill) => {
                  const isPaid = bill.paidMonths.includes(month);
                  const needsActual = Boolean(bill.variable) && !isPaid;
                  const st = billStatus(bill, month);

                  if (editId === bill.id) {
                    return (
                      <div key={bill.id} className="grid grid-cols-12 items-center gap-2 px-3 py-2.5">
                        <input
                          value={edit.name}
                          onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                          className={`${inputCls} col-span-12 sm:col-span-4`}
                        />
                        <input
                          type="number"
                          min="0"
                          value={edit.amount}
                          onChange={(e) => setEdit({ ...edit, amount: e.target.value })}
                          className={`${inputCls} col-span-5 sm:col-span-2`}
                        />
                        <label className="col-span-4 flex items-center gap-1 whitespace-nowrap text-xs text-slate-500 sm:col-span-2">
                          วันที่
                          <input
                            type="number"
                            min="1"
                            max="31"
                            value={edit.dueDay}
                            onChange={(e) => setEdit({ ...edit, dueDay: e.target.value })}
                            className={`${inputCls} w-full`}
                          />
                        </label>
                        <label className="col-span-12 flex items-center gap-1.5 text-xs text-slate-600 sm:col-span-2">
                          <input
                            type="checkbox"
                            checked={edit.variable}
                            onChange={(e) => setEdit({ ...edit, variable: e.target.checked })}
                            className="h-4 w-4 accent-indigo-600"
                          />
                          ยอดไม่แน่นอน
                        </label>
                        <div className="col-span-3 flex justify-end gap-1 sm:col-span-2">
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="rounded-lg bg-indigo-600 p-1.5 text-white hover:bg-indigo-700"
                            title="บันทึก"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditId(null)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                            title="ยกเลิก"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={bill.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => (needsActual ? payVariable(bill) : onTogglePaid(bill.id, month))}
                        className="flex items-center gap-3 text-left"
                        title={isPaid ? 'กดอีกครั้งเพื่อยกเลิกว่าจ่ายแล้ว' : 'ติ๊กว่าจ่ายแล้ว'}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-300 hover:text-slate-500" />
                        )}
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              isPaid ? 'text-slate-400 line-through' : 'text-slate-800'
                            }`}
                          >
                            {bill.name}
                          </p>
                          <span
                            className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[st.status]}`}
                          >
                            {st.label}
                            {bill.variable && !isPaid ? ' · ยอดไม่แน่นอน' : ''}
                          </span>
                        </div>
                      </button>

                      <div className="flex items-center gap-2">
                        {needsActual && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              payVariable(bill);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <input
                              type="number"
                              min="1"
                              placeholder="ยอดจริง"
                              value={actualInput[bill.id] ?? ''}
                              onChange={(e) =>
                                setActualInput((prev) => ({ ...prev, [bill.id]: e.target.value }))
                              }
                              className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              จ่ายแล้ว
                            </button>
                          </form>
                        )}
                        <span
                          className={`w-20 text-right text-sm font-bold ${
                            needsActual ? 'text-slate-400' : isPaid ? 'text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {needsActual ? '~' : ''}
                          {formatTHB(billAmountFor(bill, month))}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEdit(bill)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                          title="แก้บิล"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`ลบบิล "${bill.name}" ?`)) onDelete(bill.id);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="ลบบิล"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
