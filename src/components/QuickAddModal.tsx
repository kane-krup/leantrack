"use client";

import { useState } from "react";
import { X, Plus } from "lucide-react";
import { NewMealLog } from "@/lib/types";

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  onAdd: (meal: NewMealLog) => Promise<void>;
}

export function QuickAddModal({ open, onClose, onAdd }: QuickAddModalProps) {
  const [foodName, setFoodName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [sodium, setSodium] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!foodName.trim()) return;
    setSaving(true);
    try {
      await onAdd({
        food_name: foodName.trim(),
        calories: Number(calories) || 0,
        protein: Number(protein) || 0,
        sodium: Number(sodium) || 0,
        note: note.trim() || undefined,
      });
      setFoodName("");
      setCalories("");
      setProtein("");
      setSodium("");
      setNote("");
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
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Plus className="h-4 w-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              เพิ่มอาหารแบบด่วน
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

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              ชื่อเมนูอาหาร *
            </label>
            <input
              type="text"
              required
              placeholder="เช่น ข้าวกะเพราอกไก่ ไข่ต้ม"
              value={foodName}
              onChange={(e) => setFoodName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                แคลอรี่ (kcal)
              </label>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={calories}
                onChange={(e) => setCalories(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                โปรตีน (g)
              </label>
              <input
                type="number"
                min={0}
                step="0.1"
                placeholder="0"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                โซเดียม (mg)
              </label>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={sodium}
                onChange={(e) => setSodium(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              หมายเหตุสั้นๆ (ไม่บังคับ)
            </label>
            <input
              type="text"
              placeholder="เช่น ไม่ซดน้ำซุป / แยกน้ำจิ้ม"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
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
              {saving ? "กำลังเพิ่ม..." : "+ เพิ่มเข้าวันนี้"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
