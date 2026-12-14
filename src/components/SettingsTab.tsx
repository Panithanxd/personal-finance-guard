import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  Lock,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppState, Category, SavingsGoal } from '../types/finance';
import { formatTHB } from '../utils/budgetEngine';
import {
  exportStateAsJSON,
  exportTransactionsAsCSV,
  isValidAppState,
} from '../utils/storage';

interface SettingsTabProps {
  state: AppState;
  onUpdateSavingsGoal: (goal: SavingsGoal) => void;
  onUpdateCategoryCap: (id: string, cap: number) => void;
  onAddCategory: (cat: Omit<Category, 'id'>) => void;
  onDeleteCategory: (id: string) => void;
  onImportState: (next: AppState) => void;
  onLoadDemo: () => void;
  onResetAll: () => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  state,
  onUpdateSavingsGoal,
  onUpdateCategoryCap,
  onAddCategory,
  onDeleteCategory,
  onImportState,
  onLoadDemo,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('🛒');
  const [newCatCap, setNewCatCap] = useState('1500');
  const [importMsg, setImportMsg] = useState('');

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory({
      name: newCatName.trim(),
      icon: newCatIcon || '📦',
      color: '#6366f1',
      monthlyCap: Math.max(0, Number(newCatCap) || 0),
    });
    setNewCatName('');
    setNewCatCap('1500');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      if (!isValidAppState(parsed)) {
        setImportMsg('ไฟล์ไม่ถูกต้อง กรุณาเลือกไฟล์สำรอง JSON ที่ส่งออกจากระบบนี้');
        return;
      }
      onImportState(parsed);
      setImportMsg('กู้คืนข้อมูลสำเร็จ!');
    } catch {
      setImportMsg('ไม่สามารถอ่านไฟล์ JSON ได้');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Savings Goal */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Lock className="h-5 w-5 text-indigo-600" />
          กฎการหักเงินออมบังคับ (Pay Yourself First)
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          ระบบจะหักเงินส่วนนี้เก็บไว้ก่อน แล้วนำส่วนที่เหลือมาคำนวณเป็นโควตาใช้จ่ายต่อวัน
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={state.savingsGoal.mode}
            onChange={(e) =>
              onUpdateSavingsGoal({
                ...state.savingsGoal,
                mode: e.target.value as 'fixed' | 'percent',
              })
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800"
          >
            <option value="percent">หักเป็น % ของรายรับ</option>
            <option value="fixed">หักเป็นจำนวนเงินคงที่ (บาท)</option>
          </select>

          <input
            type="number"
            min="0"
            max={state.savingsGoal.mode === 'percent' ? 90 : undefined}
            value={state.savingsGoal.value}
            onChange={(e) =>
              onUpdateSavingsGoal({
                ...state.savingsGoal,
                value: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className="w-36 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-slate-900"
          />

          <span className="text-sm font-medium text-slate-600">
            {state.savingsGoal.mode === 'percent'
              ? '% ต่อเดือน'
              : `บาท/เดือน (${formatTHB(state.savingsGoal.value)})`}
          </span>
        </div>
      </div>

      {/* Category Caps */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900">
          เพดานรายหมวดหมู่ (Monthly Category Caps)
        </h3>
        <p className="mt-1 text-xs text-slate-500">
          กำหนดงบสูงสุดต่อเดือนของแต่ละหมวด (ใส่ 0 หากไม่ต้องการจำกัด)
        </p>

        <div className="mt-4 divide-y divide-slate-100">
          {state.categories.map((cat) => (
            <div key={cat.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={cat.monthlyCap}
                  onChange={(e) =>
                    onUpdateCategoryCap(cat.id, Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-28 rounded-lg border border-slate-200 px-2.5 py-1.5 text-right text-sm font-semibold text-slate-800"
                />
                <span className="text-xs text-slate-400">บาท</span>
                {state.categories.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="ลบหมวดหมู่"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddCategory} className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <input
            type="text"
            placeholder="ไอคอน"
            value={newCatIcon}
            onChange={(e) => setNewCatIcon(e.target.value)}
            className="w-16 rounded-xl border border-slate-200 px-2 py-2 text-center text-sm"
          />
          <input
            type="text"
            placeholder="ชื่อหมวดหมู่ใหม่"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            type="number"
            min="0"
            placeholder="เพดาน/เดือน"
            value={newCatCap}
            onChange={(e) => setNewCatCap(e.target.value)}
            className="w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            <Plus className="h-4 w-4" />
            เพิ่มหมวด
          </button>
        </form>
      </div>

      {/* Backup & Restore */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-bold text-slate-900">สำรองข้อมูลและกู้คืน</h3>
        <p className="mt-1 text-xs text-slate-500">
          ข้อมูลทั้งหมดถูกเก็บไว้ในเบราว์เซอร์ของคุณเป็นส่วนตัว แนะนำให้ Export ไฟล์ JSON เก็บไว้เป็นระยะ
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => exportStateAsJSON(state)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Download className="h-4 w-4" />
            Export JSON (สำรองข้อมูล)
          </button>

          <button
            type="button"
            onClick={() => exportTransactionsAsCSV(state)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export CSV (Excel)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={onLoadDemo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            โหลดข้อมูลของผม
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('ต้องการล้างข้อมูลทั้งหมดใช่หรือไม่?')) {
                onResetAll();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RotateCcw className="h-4 w-4" />
            ล้างข้อมูลทั้งหมด
          </button>
        </div>

        {importMsg && (
          <p className="mt-3 text-xs font-semibold text-indigo-700">{importMsg}</p>
        )}
      </div>
    </div>
  );
};
