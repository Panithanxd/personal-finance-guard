import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Flame,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type { AppState, BudgetSummary } from '../types/finance';
import { formatTHB, getTodayString } from '../utils/budgetEngine';
import { INCOME_CATEGORIES } from '../utils/storage';
import { UpcomingBills } from './UpcomingBills';

interface DashboardTabProps {
  state: AppState;
  summary: BudgetSummary;
  savingsStreak: number;
  onOpenAdd: (type: 'income' | 'expense') => void;
  onLoadDemo: () => void;
  onToggleBillPaid: (id: string, monthKey: string) => void;
  onGoBills: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  state,
  summary,
  savingsStreak,
  onOpenAdd,
  onLoadDemo,
  onToggleBillPaid,
  onGoBills,
}) => {
  const today = getTodayString();
  const todayTransactions = state.transactions
    .filter((t) => t.date === today)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const catLookup = new Map<string, { name: string; icon: string }>();
  for (const c of state.categories) catLookup.set(c.id, { name: c.name, icon: c.icon });
  for (const c of INCOME_CATEGORIES) catLookup.set(c.id, { name: c.name, icon: c.icon });

  const statusConfig = {
    safe: {
      bg: 'from-emerald-600 to-teal-700',
      badge: 'bg-emerald-400/20 text-emerald-50 border-emerald-300/30',
      icon: ShieldCheck,
      label: 'สถานะปกติ • คุมงบได้ดี',
      hint: `เหลือเวลาอีก ${summary.remainingDays} วันในเดือนนี้ (ใช้ได้วันละ ${formatTHB(summary.dailyAllowanceToday)})`,
    },
    caution: {
      bg: 'from-amber-500 to-orange-600',
      badge: 'bg-amber-950/20 text-amber-50 border-amber-200/30',
      icon: AlertTriangle,
      label: 'ใกล้เต็มโควตาวันนี้ • ระวังการใช้จ่าย',
      hint: `เหลือโควตาวันนี้ไม่มาก หากใช้เกินระบบจะหักลดงบวันถัดไปอัตโนมัติ`,
    },
    freeze: {
      bg: 'from-rose-600 to-red-700',
      badge: 'bg-rose-950/30 text-rose-50 border-rose-200/30',
      icon: AlertOctagon,
      label: 'FREEZE • เกินงบวันนี้แล้ว งดใช้จ่ายเพิ่ม!',
      hint:
        summary.totalIncome === 0
          ? 'ยังไม่มีรายรับในเดือนนี้ กรุณาบันทึกรายรับก่อนเพื่อให้ระบบคำนวณโควตา'
          : 'วันนี้ใช้เกินโควตาแล้ว ระบบจะปรับลดโควตาวันที่เหลือของเดือนเพื่อรักษาเงินออม',
    },
  }[summary.dailyStatus];

  const StatusIcon = statusConfig.icon;
  const usedPercentToday =
    summary.dailyAllowanceToday > 0
      ? Math.min(100, Math.round((summary.spentToday / summary.dailyAllowanceToday) * 100))
      : summary.spentToday > 0
        ? 100
        : 0;

  const sortedCategories = summary.categoryUsages
    .slice()
    .sort((a, b) => b.percent - a.percent);

  return (
    <div className="space-y-6">
      {/* Empty state helper */}
      {state.transactions.length === 0 && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-indigo-950">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              เริ่มต้นใช้งาน Personal Finance Guard
            </h3>
            <p className="mt-1 text-xs text-indigo-800">
              เริ่มบันทึกรายรับ (เช่น เงินเดือน) และบิลประจำเดือน เพื่อให้ระบบล็อกเงินออมและคำนวณโควตาใช้จ่ายต่อวันให้อัตโนมัติ
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => onOpenAdd('income')}
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              + เพิ่มรายรับแรก
            </button>
            <button
              type="button"
              onClick={onLoadDemo}
              className="rounded-xl border border-indigo-300 bg-white px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              โหลดข้อมูลของผม
            </button>
          </div>
        </div>
      )}

      {/* Hero Daily Allowance Card */}
      <div
        className={`rounded-3xl bg-gradient-to-br ${statusConfig.bg} p-6 text-white shadow-lg`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusConfig.badge}`}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {statusConfig.label}
          </span>
          <span className="text-xs font-medium text-white/80">
            วันที่ {today}
          </span>
        </div>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-medium text-white/85">วันนี้ใช้ได้อีก</p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight sm:text-5xl">
              {formatTHB(summary.todayRemaining)}
            </p>
            <p className="mt-2 text-xs text-white/85">{statusConfig.hint}</p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenAdd('expense')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              บันทึกรายจ่าย
            </button>
            <button
              type="button"
              onClick={() => onOpenAdd('income')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              <Plus className="h-4 w-4" />
              รายรับ
            </button>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-xs text-white/85">
            <span>ใช้ไปแล้ววันนี้ {formatTHB(summary.spentToday)}</span>
            <span>โควตาตั้งต้นวันนี้ {formatTHB(summary.dailyAllowanceToday)}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/20">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${usedPercentToday}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">เงินที่มีตอนนี้</p>
          <p
            className={`mt-1 text-xl font-bold ${
              summary.cashOnHand < 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {formatTHB(summary.cashOnHand)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            รายรับ {formatTHB(summary.totalIncome)} หักบิลที่จ่ายแล้วและรายจ่าย
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">เงินออมที่ล็อกไว้</p>
            <Lock className="h-3.5 w-3.5 text-indigo-500" />
          </div>
          <p className="mt-1 text-xl font-bold text-indigo-600">
            {formatTHB(summary.lockedSavings)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-amber-600">
            <Flame className="h-3 w-3" />
            ออมตามเป้า {savingsStreak} เดือนติด
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">บิลคงที่รายเดือน</p>
          <p className="mt-1 text-xl font-bold text-slate-800">
            {formatTHB(summary.totalFixedBills)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            จ่ายแล้ว {formatTHB(summary.paidFixedBills)} • ค้างจ่าย{' '}
            {formatTHB(Math.max(0, summary.totalFixedBills - summary.paidFixedBills))}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">งบผันแปรคงเหลือ</p>
            <Wallet className="h-3.5 w-3.5 text-slate-400" />
          </div>
          <p
            className={`mt-1 text-xl font-bold ${
              summary.remainingPool < 0 ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {formatTHB(summary.remainingPool)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            จากงบใช้ได้ {formatTHB(summary.spendablePool)}
          </p>
        </div>
      </div>

      {/* บิลที่ต้องจ่าย */}
      <UpcomingBills bills={state.fixedBills} onTogglePaid={onToggleBillPaid} onGoBills={onGoBills} />

      {/* Category Caps & Today's Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Category Caps */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900">
            เพดานการใช้จ่ายรายหมวด (เดือนนี้)
          </h3>
          <div className="mt-4 space-y-3.5">
            {sortedCategories.map(({ category, spent, cap, percent, status }) => {
              const barColor =
                status === 'over'
                  ? 'bg-rose-500'
                  : status === 'caution'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500';
              return (
                <div key={category.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">
                      {category.icon} {category.name}
                    </span>
                    <span className="font-semibold text-slate-800">
                      {formatTHB(spent)}{' '}
                      <span className="font-normal text-slate-400">
                        / {cap > 0 ? formatTHB(cap) : 'ไม่จำกัด'}
                      </span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${barColor}`}
                      style={{ width: `${cap > 0 ? Math.min(100, percent) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Today's Transactions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">รายการวันนี้</h3>
            <span className="text-xs text-slate-400">
              {todayTransactions.length} รายการ
            </span>
          </div>

          {todayTransactions.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center py-6 text-center">
              <p className="text-sm font-medium text-slate-500">
                วันนี้ยังไม่มีรายการใช้จ่าย
              </p>
              <p className="mt-1 text-xs text-slate-400">
                ยิ่งประหยัดวันนี้ โควตาวันพรุ่งนี้จะเพิ่มขึ้น!
              </p>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {todayTransactions.map((tx) => {
                const cat = catLookup.get(tx.categoryId);
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-base">
                        {cat?.icon ?? '💸'}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-slate-800">
                            {cat?.name ?? tx.categoryId}
                          </p>
                          {tx.overBudget && (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              เกินงบ
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">
                          {tx.note || (tx.overBudgetReason ? `เหตุผล: ${tx.overBudgetReason}` : '-')}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-sm font-bold ${
                        tx.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatTHB(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
