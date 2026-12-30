"use client";

import { useState, useEffect } from "react";
import { X, Target } from "lucide-react";
import { Goals } from "@/lib/types";

interface GoalsModalProps {
  open: boolean;
  goals: Goals;
  onClose: () => void;
  onSave: (next: {
    daily_calories: number;
    daily_protein: number;
    daily_sodium: number;
  }) => Promise<void>;
}

export function GoalsModal({ open, goals, onClose, onSave }: GoalsModalProps) {
  const [calories, setCalories] = useState(String(goals.daily_calories));
  const [protein, setProtein] = useState(String(goals.daily_protein));
  const [sodium, setSodium] = useState(String(goals.daily_sodium));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setCalories(String(goals.daily_calories));
      setProtein(String(goals.daily_protein));
      setSodium(String(goals.daily_sodium));
    }
  }, [open, goals]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        daily_calories: Math.max(500, Number(calories) || 1800),
        daily_protein: Math.max(0, Number(protein) || 120),
        daily_sodium: Math.max(500, Number(sodium) || 2000),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Target className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              ตั้งค่าเป้าหมายรายวัน
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="ปิด"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              แคลอรี่ต่อวัน (kcal)
            </label>
            <input
              type="number"
              min={500}
              max={10000}
              required
              value={calories}
              onChange={(e) => setCalories(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              โปรตีนต่อวัน (g)
            </label>
            <input
              type="number"
              min={0}
              max={500}
              required
              value={protein}
              onChange={(e) => setProtein(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              เพดานโซเดียมต่อวัน (mg) — แนะนำไม่เกิน 2,000 mg เพื่อลดหน้าบวม
            </label>
            <input
              type="number"
              min={500}
              max={10000}
              required
              value={sodium}
              onChange={(e) => setSodium(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "กำลังบันทึก..." : "บันทึกเป้าหมาย"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
