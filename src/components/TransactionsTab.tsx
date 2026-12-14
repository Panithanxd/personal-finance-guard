import React, { useMemo, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { BillsSection, type BillPatch } from './BillsSection';
import type { AppState } from '../types/finance';
import { formatMonthKey, formatTHB, getTodayString } from '../utils/budgetEngine';
import { INCOME_CATEGORIES } from '../utils/storage';

interface TransactionsTabProps {
  state: AppState;
  onDeleteTransaction: (id: string) => void;
  onAddFixedBill: (name: string, amount: number, dueDay: number, variable?: boolean) => void;
  onUpdateFixedBill: (id: string, patch: BillPatch) => void;
  onDeleteFixedBill: (id: string) => void;
  onToggleBillPaid: (id: string, monthKey: string, actualAmount?: number) => void;
}

export const TransactionsTab: React.FC<TransactionsTabProps> = ({
  state,
  onDeleteTransaction,
  onAddFixedBill,
  onUpdateFixedBill,
  onDeleteFixedBill,
  onToggleBillPaid,
}) => {
  const currentMonth = formatMonthKey(getTodayString());
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'over'>('all');
  const [search, setSearch] = useState('');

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

  return (
    <div className="space-y-6">
      <BillsSection
        bills={state.fixedBills}
        month={selectedMonth}
        onAdd={onAddFixedBill}
        onUpdate={onUpdateFixedBill}
        onDelete={onDeleteFixedBill}
        onTogglePaid={onToggleBillPaid}
      />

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
