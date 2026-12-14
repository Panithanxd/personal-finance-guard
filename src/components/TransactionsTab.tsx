import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, Plus, Search, Trash2 } from 'lucide-react';
import type { AppState } from '../types/finance';
import { billAmountFor, formatMonthKey, formatTHB, getTodayString } from '../utils/budgetEngine';
import { INCOME_CATEGORIES } from '../utils/storage';

interface TransactionsTabProps {
  state: AppState;
  onDeleteTransaction: (id: string) => void;
  onAddFixedBill: (name: string, amount: number, dueDay: number, variable?: boolean) => void;
  onDeleteFixedBill: (id: string) => void;
  onToggleBillPaid: (id: string, monthKey: string, actualAmount?: number) => void;
}

export const TransactionsTab: React.FC<TransactionsTabProps> = ({
  state,
  onDeleteTransaction,
  onAddFixedBill,
  onDeleteFixedBill,
  onToggleBillPaid,
}) => {
  const currentMonth = formatMonthKey(getTodayString());
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'over'>('all');
  const [search, setSearch] = useState('');

  // Fixed bill form
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDay, setBillDueDay] = useState('5');
  const [billVariable, setBillVariable] = useState(false);
  // ยอดจริงที่พิมพ์ไว้ของบิลยอดไม่แน่นอน (แยกตาม id บิล)
  const [actualInput, setActualInput] = useState<Record<string, string>>({});

  const catLookup = useMemo(() => {
    const map = new Map<string, { name: string; icon: string }>();
    for (const c of state.categories) map.set(c.id, { name: c.name, icon: c.icon });
    for (const c of INCOME_CATEGORIES) map.set(c.id, { name: c.name, icon: c.icon });
    return map;
  }, [state.categories]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth]);
    for (const t of state.transactions) set.add(formatMonthKey(t.date));
    return Array.from(set).sort().reverse();
  }, [state.transactions, currentMonth]);

  const filteredTransactions = useMemo(() => {
    return state.transactions
      .filter((t) => formatMonthKey(t.date) === selectedMonth)
      .filter((t) => {
        if (typeFilter === 'income') return t.type === 'income';
        if (typeFilter === 'expense') return t.type === 'expense';
        if (typeFilter === 'over') return Boolean(t.overBudget);
        return true;
      })
      .filter((t) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        const catName = catLookup.get(t.categoryId)?.name.toLowerCase() ?? '';
        return (
          catName.includes(q) ||
          (t.note || '').toLowerCase().includes(q) ||
          (t.overBudgetReason || '').toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [state.transactions, selectedMonth, typeFilter, search, catLookup]);

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billAmount);
    const day = Math.min(31, Math.max(1, Number(billDueDay) || 1));
    if (!billName.trim()) return;
    if (!billVariable && !(amt > 0)) return;
    onAddFixedBill(billName.trim(), Math.max(0, amt || 0), day, billVariable);
    setBillName('');
    setBillAmount('');
    setBillVariable(false);
  };

  return (
    <div className="space-y-6">
      {/* Fixed Bills Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <CalendarClock className="h-5 w-5 text-indigo-600" />
              บิลคงที่ประจำเดือน ({selectedMonth})
            </h3>
            <p className="text-xs text-slate-500">
              บิลเหล่านี้จะถูกหักกันวงเงินไว้ล่วงหน้าทุกเดือน เพื่อไม่ให้เผลอใช้เงินส่วนนี้
            </p>
          </div>
        </div>

        <form onSubmit={handleAddBill} className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="text"
            placeholder="ชื่อบิล เช่น ค่าเช่า, ค่าเน็ต, ค่าผ่อนรถ"
            value={billName}
            onChange={(e) => setBillName(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:col-span-5"
          />
          <input
            type="number"
            min="1"
            placeholder={billVariable ? 'กันไว้ประมาณ (บาท)' : 'จำนวนเงิน (บาท)'}
            value={billAmount}
            onChange={(e) => setBillAmount(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:col-span-3"
          />
          <input
            type="number"
            min="1"
            max="31"
            placeholder="วันที่จ่าย"
            value={billDueDay}
            onChange={(e) => setBillDueDay(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none sm:col-span-2"
          />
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
              checked={billVariable}
              onChange={(e) => setBillVariable(e.target.checked)}
              className="h-4 w-4 accent-indigo-600"
            />
            ยอดไม่แน่นอน (เช่น ค่าน้ำ ค่าไฟ) — กันเงินไว้ประมาณก่อน พอบิลมาค่อยใส่ยอดจริงตอนกดจ่าย
          </label>
        </form>

        {state.fixedBills.length > 0 && (
          <div className="mt-4 divide-y divide-slate-100">
            {state.fixedBills.map((bill) => {
              const isPaid = bill.paidMonths.includes(selectedMonth);
              const shownAmount = billAmountFor(bill, selectedMonth);
              const needsActual = Boolean(bill.variable) && !isPaid;
              const payVariable = () => {
                const v = Number(actualInput[bill.id]);
                if (!(v > 0)) return;
                onToggleBillPaid(bill.id, selectedMonth, v);
                setActualInput((prev) => ({ ...prev, [bill.id]: '' }));
              };
              return (
                <div key={bill.id} className="flex items-center justify-between py-2.5">
                  <button
                    type="button"
                    onClick={() => (needsActual ? payVariable() : onToggleBillPaid(bill.id, selectedMonth))}
                    className="flex items-center gap-3 text-left"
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
                      <p className="text-xs text-slate-400">
                        ครบกำหนดทุกวันที่ {bill.dueDay} • {isPaid ? 'จ่ายแล้วเดือนนี้' : 'ยังไม่จ่าย'}
                        {bill.variable && !isPaid && ' • ยอดไม่แน่นอน กันไว้ประมาณ'}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-3">
                    {needsActual && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          payVariable();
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
                    <span className={`text-sm font-bold ${needsActual ? 'text-slate-400' : 'text-slate-800'}`}>
                      {needsActual ? '~' : ''}
                      {formatTHB(shownAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteFixedBill(bill.id)}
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
        )}
      </div>

      {/* Transaction History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h3 className="text-base font-bold text-slate-900">ประวัติรายรับ-รายจ่าย</h3>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  เดือน {m}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as 'all' | 'income' | 'expense' | 'over')
              }
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">ทั้งหมด</option>
              <option value="expense">เฉพาะรายจ่าย</option>
              <option value="income">เฉพาะรายรับ</option>
              <option value="over">เฉพาะรายการ [เกินงบ]</option>
            </select>

            <div className="relative">
              <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="ค้นหา..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="rounded-xl border border-slate-200 py-1.5 pr-3 pl-8 text-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            ไม่พบรายการที่ตรงกับเงื่อนไข
          </p>
        ) : (
          <div className="mt-4 divide-y divide-slate-100">
            {filteredTransactions.map((tx) => {
              const cat = catLookup.get(tx.categoryId);
              return (
                <div
                  key={tx.id}
                  className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-lg">
                      {cat?.icon ?? '💸'}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-800">
                          {cat?.name ?? tx.categoryId}
                        </span>
                        <span className="text-xs text-slate-400">{tx.date}</span>
                        {tx.overBudget && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            เกินงบ
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {tx.note || '-'}
                        {tx.overBudgetReason ? ` (เหตุผล: ${tx.overBudgetReason})` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-sm font-bold ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatTHB(tx.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTransaction(tx.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="ลบรายการ"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
