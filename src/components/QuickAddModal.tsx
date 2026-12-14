import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, PlusCircle, ShieldAlert, X } from 'lucide-react';
import type { AppState, Transaction, TransactionType } from '../types/finance';
import { checkExpenseGuardrail, formatTHB, getTodayString } from '../utils/budgetEngine';
import { INCOME_CATEGORIES } from '../utils/storage';

interface QuickAddModalProps {
  isOpen: boolean;
  initialType?: TransactionType;
  state: AppState;
  onClose: () => void;
  onSave: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
}

const PRESET_REASONS = [
  'จำเป็นเร่งด่วน / ฉุกเฉิน',
  'ยอมลดโควตาวันพรุ่งนี้',
  'จ่ายแทนคนอื่น / เดี๋ยวได้คืน',
];

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  initialType = 'expense',
  state,
  onClose,
  onSave,
}) => {
  const today = getTodayString();
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState(
    initialType === 'expense' ? state.categories[0]?.id ?? 'food' : 'salary'
  );
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const amount = Number(amountStr) || 0;

  const guardrail = useMemo(() => {
    if (type !== 'expense' || amount <= 0) {
      return {
        exceedsDaily: false,
        exceedsCategory: false,
        dailyOverflowAmount: 0,
        categoryOverflowAmount: 0,
      };
    }
    return checkExpenseGuardrail(state, amount, categoryId, date, today);
  }, [type, amount, categoryId, date, state, today]);

  const isOverBudget = guardrail.exceedsDaily || guardrail.exceedsCategory;

  if (!isOpen) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategoryId(
      nextType === 'expense' ? state.categories[0]?.id ?? 'food' : INCOME_CATEGORIES[0].id
    );
    setReason('');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      setError('กรุณาระบุจำนวนเงินที่มากกว่า 0 บาท');
      return;
    }
    if (isOverBudget && !reason.trim()) {
      setError('รายการนี้เกินงบที่ตั้งไว้ กรุณาระบุเหตุผลก่อนบันทึก');
      return;
    }

    onSave({
      type,
      amount,
      categoryId,
      date,
      note: note.trim(),
      overBudget: isOverBudget ? true : undefined,
      overBudgetReason: isOverBudget ? reason.trim() : undefined,
    });

    setAmountStr('');
    setNote('');
    setReason('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">บันทึกรายการใหม่</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              type === 'expense'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            รายจ่าย
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              type === 'income'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            รายรับ
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              จำนวนเงิน (บาท)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              placeholder="0"
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                setError('');
              }}
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-xl font-bold text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                หมวดหมู่
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              >
                {type === 'expense'
                  ? state.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))
                  : INCOME_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                วันที่
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              บันทึกเพิ่มเติม (ไม่บังคับ)
            </label>
            <input
              type="text"
              placeholder="เช่น ข้าวมันไก่, ค่ารถไฟฟ้า, เงินเดือน..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {isOverBudget && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5">
              <div className="flex items-start gap-2.5 text-rose-800">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">คำเตือน: รายการนี้เกินงบที่กำหนด!</p>
                  {guardrail.exceedsDaily && (
                    <p>
                      • เกินโควตาวันนี้{' '}
                      <span className="font-semibold">
                        {formatTHB(guardrail.dailyOverflowAmount)}
                      </span>{' '}
                      (พรุ่งนี้โควตาจะลดลงอัตโนมัติ)
                    </p>
                  )}
                  {guardrail.exceedsCategory && (
                    <p>
                      • เกินเพดานหมวด "{guardrail.categoryName}"{' '}
                      <span className="font-semibold">
                        {formatTHB(guardrail.categoryOverflowAmount)}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1.5 block text-xs font-semibold text-rose-800">
                  ระบุเหตุผลที่ต้องจ่ายเกินงบ (บังคับ)
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {PRESET_REASONS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReason(preset);
                        setError('');
                      }}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                        reason === preset
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-rose-200 bg-white text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="หรือพิมพ์เหตุผลของคุณเอง..."
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setError('');
                  }}
                  className="w-full rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg bg-rose-100 px-3 py-2 text-xs font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className={`flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white shadow-sm transition ${
              isOverBudget
                ? 'bg-rose-600 hover:bg-rose-700'
                : type === 'expense'
                  ? 'bg-slate-900 hover:bg-slate-800'
                  : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {isOverBudget ? (
              <>
                <ShieldAlert className="h-4 w-4" />
                ยืนยันบันทึก (ติดป้ายเกินงบ)
              </>
            ) : (
              <>
                {type === 'expense' ? (
                  <PlusCircle className="h-4 w-4" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                บันทึก{type === 'expense' ? 'รายจ่าย' : 'รายรับ'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
