"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Camera,
  Plus,
  Settings2,
  Trash2,
  Flame,
  Beef,
  Droplets,
  AlertTriangle,
  Utensils,
} from "lucide-react";
import { Goals, MealLog, NewMealLog } from "@/lib/types";
import {
  fetchGoals,
  updateGoals,
  fetchMealsByDate,
  addMealLog,
  deleteMealLog,
} from "@/lib/storage";
import { getLocalDateString, formatThaiDate, formatThaiTime } from "@/lib/date";
import { DemoBanner } from "@/components/DemoBanner";
import { GoalsModal } from "@/components/GoalsModal";
import { QuickAddModal } from "@/components/QuickAddModal";

export default function TodayPage() {
  const [goals, setGoals] = useState<Goals>({
    id: "demo-goals-1",
    daily_calories: 1800,
    daily_protein: 120,
    daily_sodium: 2000,
  });
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const today = getLocalDateString();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [g, m] = await Promise.all([fetchGoals(), fetchMealsByDate(today)]);
      setGoals(g);
      setMeals(m);
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalCalories = meals.reduce((sum, m) => sum + m.calories, 0);
  const totalProtein = Math.round(meals.reduce((sum, m) => sum + m.protein, 0) * 10) / 10;
  const totalSodium = meals.reduce((sum, m) => sum + m.sodium, 0);

  const calPercent = Math.min(100, Math.round((totalCalories / goals.daily_calories) * 100));
  const proPercent = Math.min(100, Math.round((totalProtein / Math.max(1, goals.daily_protein)) * 100));
  const sodPercent = Math.min(100, Math.round((totalSodium / goals.daily_sodium) * 100));

  const isCalOver = totalCalories > goals.daily_calories;
  const isSodiumOver = totalSodium > goals.daily_sodium;
  const isSodiumWarn = !isSodiumOver && sodPercent >= 80;

  async function handleSaveGoals(next: {
    daily_calories: number;
    daily_protein: number;
    daily_sodium: number;
  }) {
    const saved = await updateGoals({ id: goals.id, ...next });
    setGoals(saved);
  }

  async function handleQuickAdd(meal: NewMealLog) {
    const created = await addMealLog({ ...meal, log_date: today });
    setMeals((prev) => [created, ...prev]);
  }

  async function handleDelete(id: string) {
    setMeals((prev) => prev.filter((m) => m.id !== id));
    await deleteMealLog(id);
  }

  return (
    <div className="space-y-5">
      <DemoBanner />

      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {formatThaiDate(today, "full")}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            สรุปวันนี้
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setGoalsOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50"
        >
          <Settings2 className="h-4 w-4 text-slate-500" />
          ตั้งค่าเป้าหมาย
        </button>
      </div>

      {/* Sodium Over Alert */}
      {isSodiumOver && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>
            <p className="font-semibold">
              โซเดียมเกินเป้าหมายแล้ว ({totalSodium.toLocaleString()} /{" "}
              {goals.daily_sodium.toLocaleString()} mg)
            </p>
            <p className="text-xs text-rose-700">
              แนะนำให้ดื่มน้ำเปล่าเพิ่มและเลี่ยงน้ำซุป/น้ำจิ้มในมื้อถัดไปเพื่อลดอาการหน้าบวม
            </p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* Calories Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Flame
                className={`h-4 w-4 ${
                  isCalOver ? "text-rose-500" : "text-emerald-500"
                }`}
              />
              แคลอรี่
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isCalOver
                  ? "bg-rose-50 text-rose-600"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isCalOver
                ? `เกิน ${(totalCalories - goals.daily_calories).toLocaleString()}`
                : `เหลือ ${(goals.daily_calories - totalCalories).toLocaleString()}`}
            </span>
          </div>
          <div className="mb-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-bold tracking-tight ${
                isCalOver ? "text-rose-600" : "text-slate-900"
              }`}
            >
              {totalCalories.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">
              / {goals.daily_calories.toLocaleString()} kcal
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isCalOver ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{ width: `${calPercent}%` }}
            />
          </div>
        </div>

        {/* Protein Card */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Beef className="h-4 w-4 text-sky-500" />
              โปรตีน
            </span>
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
              {proPercent}%
            </span>
          </div>
          <div className="mb-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight text-slate-900">
              {totalProtein}
            </span>
            <span className="text-xs text-slate-400">
              / {goals.daily_protein} g
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-500"
              style={{ width: `${proPercent}%` }}
            />
          </div>
        </div>

        {/* Sodium Card */}
        <div
          className={`rounded-2xl border p-4 shadow-xs transition-colors ${
            isSodiumOver
              ? "border-rose-300 bg-rose-50/40"
              : "border-slate-200/80 bg-white"
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Droplets
                className={`h-4 w-4 ${
                  isSodiumOver
                    ? "text-rose-600"
                    : isSodiumWarn
                      ? "text-amber-500"
                      : "text-emerald-500"
                }`}
              />
              โซเดียม (ลดบวม)
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isSodiumOver
                  ? "bg-rose-100 text-rose-700"
                  : isSodiumWarn
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isSodiumOver
                ? "เกินเป้า!"
                : isSodiumWarn
                  ? "ใกล้เต็ม"
                  : `${sodPercent}%`}
            </span>
          </div>
          <div className="mb-2 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-bold tracking-tight ${
                isSodiumOver
                  ? "text-rose-600"
                  : isSodiumWarn
                    ? "text-amber-600"
                    : "text-slate-900"
              }`}
            >
              {totalSodium.toLocaleString()}
            </span>
            <span className="text-xs text-slate-400">
              / {goals.daily_sodium.toLocaleString()} mg
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isSodiumOver
                  ? "bg-rose-500"
                  : isSodiumWarn
                    ? "bg-amber-500"
                    : "bg-emerald-500"
              }`}
              style={{ width: `${sodPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/scan"
          className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-3.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700"
        >
          <Camera className="h-4 w-4" />
          สแกนอาหารด้วย AI
        </Link>
        <button
          type="button"
          onClick={() => setQuickAddOpen(true)}
          className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-50"
        >
          <Plus className="h-4 w-4" />
          กรอกเพิ่มด่วน
        </button>
      </div>

      {/* Today's Meal List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            รายการอาหารวันนี้ ({meals.length})
          </h2>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl bg-slate-200/60"
              />
            ))}
          </div>
        ) : meals.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Utensils className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              ยังไม่มีรายการอาหารวันนี้
            </p>
            <p className="mt-1 text-xs text-slate-500">
              กดสแกนรูปอาหารด้วย AI หรือกรอกเพิ่มด่วนด้านบนได้เลย
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {meals.map((meal) => {
              const highSodium = meal.sodium >= 800;
              return (
                <li
                  key={meal.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-slate-300"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-sm font-semibold text-slate-900">
                        {meal.food_name}
                      </h3>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {formatThaiTime(meal.created_at)}
                      </span>
                    </div>

                    {meal.note && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {meal.note}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                      <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-700">
                        {meal.calories.toLocaleString()} kcal
                      </span>
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700">
                        โปรตีน {meal.protein} g
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 ${
                          highSodium
                            ? "bg-rose-50 font-semibold text-rose-600"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        โซเดียม {meal.sodium.toLocaleString()} mg
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(meal.id)}
                    className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`ลบ ${meal.food_name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <GoalsModal
        open={goalsOpen}
        goals={goals}
        onClose={() => setGoalsOpen(false)}
        onSave={handleSaveGoals}
      />

      <QuickAddModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
        onAdd={handleQuickAdd}
      />
    </div>
  );
}
