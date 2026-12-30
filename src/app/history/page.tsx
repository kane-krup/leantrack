"use client";

import { useEffect, useState, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Cell,
  CartesianGrid,
} from "recharts";
import {
  Flame,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  XCircle,
  MinusCircle,
} from "lucide-react";
import { Goals, MealLog } from "@/lib/types";
import {
  fetchGoals,
  fetchMealsInRange,
  buildDailySummaries,
  calculateStreak,
} from "@/lib/storage";
import { formatThaiDate, formatThaiTime } from "@/lib/date";
import { DemoBanner } from "@/components/DemoBanner";

export default function HistoryPage() {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [goals, setGoals] = useState<Goals>({
    id: "demo-goals-1",
    daily_calories: 1800,
    daily_protein: 120,
    daily_sodium: 2000,
  });
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [g, m] = await Promise.all([
          fetchGoals(),
          fetchMealsInRange(rangeDays),
        ]);
        if (!active) return;
        setGoals(g);
        setMeals(m);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [rangeDays]);

  const summaries = useMemo(
    () => buildDailySummaries(meals, goals, rangeDays),
    [meals, goals, rangeDays]
  );

  const streak = useMemo(() => calculateStreak(summaries), [summaries]);

  const chartData = useMemo(
    () =>
      summaries.map((s) => ({
        ...s,
        label: formatThaiDate(s.date, "short"),
      })),
    [summaries]
  );

  const reversedSummaries = useMemo(() => [...summaries].reverse(), [summaries]);

  return (
    <div className="space-y-5">
      <DemoBanner />

      {/* Header + Range Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            ย้อนหลัง &amp; กราฟวินัย
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            ติดตามความสม่ำเสมอในการคุมแคลอรี่และโซเดียม
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setRangeDays(7)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              rangeDays === 7
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            7 วัน
          </button>
          <button
            type="button"
            onClick={() => setRangeDays(30)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              rangeDays === 30
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            30 วัน
          </button>
        </div>
      </div>

      {/* Streak Card */}
      <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-500 to-teal-500 p-5 text-white shadow-sm">
        <div>
          <p className="text-xs font-medium text-emerald-50">
            วินัยต่อเนื่อง (Streak)
          </p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-4xl font-bold tracking-tight">{streak}</span>
            <span className="text-sm font-medium text-emerald-50">
              วันติดกัน
            </span>
          </div>
          <p className="mt-1 text-[11px] text-emerald-100">
            คุมทั้งแคลอรี่ (≤ {goals.daily_calories.toLocaleString()}) และโซเดียม (≤{" "}
            {goals.daily_sodium.toLocaleString()} mg)
          </p>
        </div>
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
          <Flame className="h-8 w-8 text-white" />
        </div>
      </div>

      {/* Charts */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4">
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />
          <div className="h-64 animate-pulse rounded-2xl bg-slate-200/60" />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Calories Chart */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  แคลอรี่รายวัน (kcal)
                </h2>
                <p className="text-[11px] text-slate-500">
                  เส้นประเป้าหมาย: {goals.daily_calories.toLocaleString()} kcal
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
                  ไม่เกินเป้า
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
                  เกินเป้า
                </span>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    interval={rangeDays === 30 ? 4 : 0}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => [
                      `${val.toLocaleString()} kcal`,
                      "แคลอรี่",
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <ReferenceLine
                    y={goals.daily_calories}
                    stroke="#0f172a"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Bar dataKey="calories" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.date}
                        fill={
                          entry.meals.length === 0
                            ? "#e2e8f0"
                            : entry.calories <= goals.daily_calories
                              ? "#10b981"
                              : "#f43f5e"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Sodium Chart */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  โซเดียมรายวัน (mg)
                </h2>
                <p className="text-[11px] text-slate-500">
                  เส้นประเป้าหมาย: {goals.daily_sodium.toLocaleString()} mg
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" />
                  ไม่เกินเป้า
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
                  เกินเป้า
                </span>
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f1f5f9"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                    interval={rangeDays === 30 ? 4 : 0}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val: number) => [
                      `${val.toLocaleString()} mg`,
                      "โซเดียม",
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <ReferenceLine
                    y={goals.daily_sodium}
                    stroke="#e11d48"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Bar dataKey="sodium" radius={[6, 6, 0, 0]} maxBarSize={36}>
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.date}
                        fill={
                          entry.meals.length === 0
                            ? "#e2e8f0"
                            : entry.sodium <= goals.daily_sodium
                              ? "#0ea5e9"
                              : "#f43f5e"
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Daily Summary List (Expandable) */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900">
          สรุปรายวันย้อนหลัง ({rangeDays} วัน)
        </h2>

        <div className="space-y-2">
          {reversedSummaries.map((day) => {
            const isExpanded = expandedDate === day.date;
            const hasMeals = day.meals.length > 0;
            return (
              <div
                key={day.date}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedDate(isExpanded ? null : day.date)
                  }
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    {!hasMeals ? (
                      <MinusCircle className="h-5 w-5 shrink-0 text-slate-300" />
                    ) : day.isOnTrack ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-rose-500" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {formatThaiDate(day.date, "full")}
                      </p>
                      <p className="text-xs text-slate-500">
                        {hasMeals
                          ? `${day.meals.length} รายการ · โปรตีน ${day.protein} g`
                          : "ยังไม่มีบันทึก"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p
                        className={`text-xs font-bold ${
                          hasMeals && day.calories > goals.daily_calories
                            ? "text-rose-600"
                            : "text-slate-800"
                        }`}
                      >
                        {day.calories.toLocaleString()} kcal
                      </p>
                      <p
                        className={`text-[11px] font-medium ${
                          hasMeals && day.sodium > goals.daily_sodium
                            ? "text-rose-600"
                            : "text-slate-500"
                        }`}
                      >
                        {day.sodium.toLocaleString()} mg Na
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                    {!hasMeals ? (
                      <p className="text-xs text-slate-500">
                        ไม่มีรายการอาหารที่บันทึกในวันนี้
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200/70">
                        {day.meals.map((meal) => (
                          <li
                            key={meal.id}
                            className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0"
                          >
                            <div>
                              <p className="text-xs font-semibold text-slate-800">
                                {meal.food_name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {formatThaiTime(meal.created_at)}
                                {meal.note ? ` · ${meal.note}` : ""}
                              </p>
                            </div>
                            <div className="shrink-0 text-right text-[11px] text-slate-600">
                              <span className="font-semibold text-emerald-700">
                                {meal.calories} kcal
                              </span>
                              <span className="mx-1 text-slate-300">|</span>
                              <span>{meal.sodium} mg</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
