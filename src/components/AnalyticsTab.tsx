import React, { useMemo } from 'react';
import { Award, BarChart3, PiggyBank, TrendingUp } from 'lucide-react';
import type { AppState, BudgetSummary } from '../types/finance';
import {
  calculateBudgetSummary,
  formatMonthKey,
  formatTHB,
  getDaysInMonth,
} from '../utils/budgetEngine';

interface AnalyticsTabProps {
  state: AppState;
  currentSummary: BudgetSummary;
  savingsStreak: number;
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({
  state,
  currentSummary,
  savingsStreak,
}) => {
  const monthlyStats = useMemo(() => {
    const keys = Array.from(
      new Set([
        currentSummary.monthKey,
        ...state.transactions.map((t) => formatMonthKey(t.date)),
      ])
    )
      .sort()
      .slice(-6);

    return keys.map((mKey) => {
      const [y, m] = mKey.split('-').map(Number);
      const lastDay = `${mKey}-${String(getDaysInMonth(y, m)).padStart(2, '0')}`;
      const sum = calculateBudgetSummary(state, lastDay);
      return {
        monthKey: mKey,
        income: sum.totalIncome,
        expenses: sum.totalFixedBills + sum.totalVariableExpenses,
        savings: sum.projectedSavings,
        goal: sum.lockedSavings,
      };
    });
  }, [state, currentSummary.monthKey]);

  const maxBarValue = useMemo(() => {
    let max = 1000;
    for (const m of monthlyStats) {
      max = Math.max(max, m.income, m.expenses, m.savings);
    }
    return max;
  }, [monthlyStats]);

  const totalOverBudgetCount = state.transactions.filter(
    (t) => formatMonthKey(t.date) === currentSummary.monthKey && t.overBudget
  ).length;

  return (
    <div className="space-y-6">
      {/* Savings Vault Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
          <div className="flex items-center gap-2 text-indigo-700">
            <PiggyBank className="h-5 w-5" />
            <span className="text-xs font-bold uppercase">คาดการณ์เงินออมเดือนนี้</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-indigo-950">
            {formatTHB(currentSummary.projectedSavings)}
          </p>
          <p className="mt-1 text-xs text-indigo-700">
            เป้าหมายที่ล็อกไว้: {formatTHB(currentSummary.lockedSavings)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center gap-2 text-amber-700">
            <Award className="h-5 w-5" />
            <span className="text-xs font-bold uppercase">สถิติออมสำเร็จต่อเนื่อง</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-950">
            {savingsStreak} เดือน
          </p>
          <p className="mt-1 text-xs text-amber-700">
            นับเฉพาะเดือนที่เหลือเงินออมไม่ต่ำกว่าเป้า
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-slate-600">
            <TrendingUp className="h-5 w-5" />
            <span className="text-xs font-bold uppercase">วินัยการใช้เงินเดือนนี้</span>
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {totalOverBudgetCount} ครั้ง
          </p>
          <p className="mt-1 text-xs text-slate-500">
            จำนวนรายการที่บันทึกแบบ [เกินงบ]
          </p>
        </div>
      </div>

      {/* Monthly Comparison Bar Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <BarChart3 className="h-5 w-5 text-indigo-600" />
            เปรียบเทียบรายรับ – รายจ่าย – เงินออม (ย้อนหลังสูงสุด 6 เดือน)
          </h3>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> รายรับ
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> รายจ่ายรวม
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> เงินออมคงเหลือ
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
          {monthlyStats.map((m) => {
            const incH = Math.round((m.income / maxBarValue) * 140);
            const expH = Math.round((m.expenses / maxBarValue) * 140);
            const savH = Math.round((m.savings / maxBarValue) * 140);
            return (
              <div key={m.monthKey} className="flex flex-col items-center">
                <div className="flex h-40 items-end gap-1.5">
                  <div
                    className="w-4 rounded-t-md bg-emerald-500 transition-all"
                    style={{ height: `${Math.max(4, incH)}px` }}
                    title={`รายรับ: ${formatTHB(m.income)}`}
                  />
                  <div
                    className="w-4 rounded-t-md bg-rose-500 transition-all"
                    style={{ height: `${Math.max(4, expH)}px` }}
                    title={`รายจ่าย: ${formatTHB(m.expenses)}`}
                  />
                  <div
                    className="w-4 rounded-t-md bg-indigo-500 transition-all"
                    style={{ height: `${Math.max(4, savH)}px` }}
                    title={`เงินออม: ${formatTHB(m.savings)}`}
                  />
                </div>
                <span className="mt-2 text-xs font-semibold text-slate-700">
                  {m.monthKey}
                </span>
                <span className="text-[11px] text-indigo-600">
                  ออม {formatTHB(m.savings)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
