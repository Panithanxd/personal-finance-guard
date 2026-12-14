import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  LayoutDashboard,
  ListOrdered,
  Plus,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { AnalyticsTab } from './components/AnalyticsTab';
import { DashboardTab } from './components/DashboardTab';
import { QuickAddModal } from './components/QuickAddModal';
import { SettingsTab } from './components/SettingsTab';
import { TransactionsTab } from './components/TransactionsTab';
import { createMyState } from './data/myProfile';
import type { BillPatch } from './components/BillsSection';
import type { AppState, Category, SavingsGoal, Transaction, TransactionType } from './types/finance';
import {
  calculateBudgetSummary,
  calculateSavingsStreak,
  getTodayString,
} from './utils/budgetEngine';
import {
  createInitialState,
  loadState,
  saveState,
} from './utils/storage';

type TabKey = 'dashboard' | 'transactions' | 'analytics' | 'settings';

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('expense');

  useEffect(() => {
    saveState(state);
  }, [state]);

  const today = getTodayString();
  const summary = useMemo(() => calculateBudgetSummary(state, today), [state, today]);
  const savingsStreak = useMemo(() => calculateSavingsStreak(state, today), [state, today]);

  const openAddModal = (type: TransactionType) => {
    setModalInitialType(type);
    setModalOpen(true);
  };

  const handleSaveTransaction = (tx: Omit<Transaction, 'id' | 'createdAt'>) => {
    const nextTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      transactions: [nextTx, ...prev.transactions],
    }));
  };

  const handleDeleteTransaction = (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  };

  const handleAddFixedBill = (name: string, amount: number, dueDay: number, variable = false) => {
    setState((prev) => ({
      ...prev,
      fixedBills: [
        ...prev.fixedBills,
        {
          id: `bill-${Date.now()}`,
          name,
          amount,
          dueDay,
          paidMonths: [],
          ...(variable ? { variable: true, actualAmounts: {} } : {}),
        },
      ],
    }));
  };

  const handleUpdateFixedBill = (id: string, patch: BillPatch) => {
    setState((prev) => ({
      ...prev,
      fixedBills: prev.fixedBills.map((b) => {
        if (b.id !== id) return b;
        const next = { ...b, ...patch };
        if (next.variable && !next.actualAmounts) next.actualAmounts = {};
        return next;
      }),
    }));
  };

  const handleDeleteFixedBill = (id: string) => {
    setState((prev) => ({
      ...prev,
      fixedBills: prev.fixedBills.filter((b) => b.id !== id),
    }));
  };

  // actualAmount: ยอดจริงของบิลยอดไม่แน่นอน (ส่งมาตอนกดจ่าย)
  const handleToggleBillPaid = (id: string, monthKey: string, actualAmount?: number) => {
    setState((prev) => ({
      ...prev,
      fixedBills: prev.fixedBills.map((b) => {
        if (b.id !== id) return b;
        const exists = b.paidMonths.includes(monthKey);
        const actualAmounts = { ...(b.actualAmounts ?? {}) };
        if (exists) delete actualAmounts[monthKey];
        else if (actualAmount !== undefined) actualAmounts[monthKey] = actualAmount;
        return {
          ...b,
          paidMonths: exists
            ? b.paidMonths.filter((m) => m !== monthKey)
            : [...b.paidMonths, monthKey],
          ...(b.variable || b.actualAmounts ? { actualAmounts } : {}),
        };
      }),
    }));
  };

  const handleUpdateSavingsGoal = (savingsGoal: SavingsGoal) => {
    setState((prev) => ({ ...prev, savingsGoal }));
  };

  const handleUpdateCategoryCap = (id: string, monthlyCap: number) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, monthlyCap } : c)),
    }));
  };

  const handleAddCategory = (cat: Omit<Category, 'id'>) => {
    setState((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { ...cat, id: `cat-${Date.now()}` },
      ],
    }));
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
    }));
  };

  const tabs: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'dashboard', label: 'ภาพรวมวันนี้', icon: LayoutDashboard },
    { key: 'transactions', label: 'รายการ & บิล', icon: ListOrdered },
    { key: 'analytics', label: 'วิเคราะห์ & ออม', icon: BarChart3 },
    { key: 'settings', label: 'กฎการเงิน & สำรอง', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pb-20 sm:pb-10">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                Personal Finance Guard
              </h1>
              <p className="text-[11px] text-slate-500">
                ระบบคุมงบรายวัน & หักออมอัตโนมัติ (ส่วนตัว)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openAddModal('expense')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            บันทึกรายการ
          </button>
        </div>

        {/* Desktop Tabs */}
        <div className="mx-auto hidden max-w-5xl gap-1 px-4 sm:flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6">
        {activeTab === 'dashboard' && (
          <DashboardTab
            state={state}
            summary={summary}
            savingsStreak={savingsStreak}
            onOpenAdd={openAddModal}
            onLoadDemo={() => setState(createMyState())}
            onToggleBillPaid={handleToggleBillPaid}
            onGoBills={() => setActiveTab('transactions')}
          />
        )}
        {activeTab === 'transactions' && (
          <TransactionsTab
            state={state}
            onDeleteTransaction={handleDeleteTransaction}
            onAddFixedBill={handleAddFixedBill}
            onUpdateFixedBill={handleUpdateFixedBill}
            onDeleteFixedBill={handleDeleteFixedBill}
            onToggleBillPaid={handleToggleBillPaid}
          />
        )}
        {activeTab === 'analytics' && (
          <AnalyticsTab
            state={state}
            currentSummary={summary}
            savingsStreak={savingsStreak}
          />
        )}
        {activeTab === 'settings' && (
          <SettingsTab
            state={state}
            onUpdateSavingsGoal={handleUpdateSavingsGoal}
            onUpdateCategoryCap={handleUpdateCategoryCap}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            onImportState={(next) => setState(next)}
            onLoadDemo={() => setState(createMyState())}
            onResetAll={() => setState(createInitialState())}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200 bg-white sm:hidden">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${
                active ? 'text-slate-900' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <QuickAddModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        state={state}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTransaction}
      />
    </div>
  );
}

export default App;
