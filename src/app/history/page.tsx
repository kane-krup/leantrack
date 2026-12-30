"use client";

import { useEffect, useState, useMemo } from "react";
import { ChevronDown, ChevronUp, TrendingUp } from "lucide-react";
import { Goals, MealLog } from "@/lib/types";
import {
  fetchGoals,
  fetchMealsInRange,
  buildDailySummaries,
  calculateStreak,
} from "@/lib/storage";
import { formatThaiDate, formatThaiTime } from "@/lib/date";

type MetricKey = "calories" | "protein" | "sodium" | "sugar";

const METRIC_ORDER: MetricKey[] = ["calories", "protein", "sodium", "sugar"];

function smoothPath(points: { x: number; y: number }[], minY: number, maxY: number): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(maxY, Math.max(minY, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(maxY, Math.max(minY, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function HistoryPage() {
  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const [goals, setGoals] = useState<Goals>({
    id: "demo-goals-1",
    daily_calories: 1800,
    daily_protein: 120,
    daily_sodium: 2000,
  });
  const sugarGoal = 24;
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [activeMetrics, setActiveMetrics] = useState<MetricKey[]>([
    "calories",
    "protein",
    "sodium",
  ]);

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

  const baseSummaries = useMemo(
    () => buildDailySummaries(meals, goals, rangeDays),
    [meals, goals, rangeDays]
  );

  const summaries = useMemo(
    () =>
      baseSummaries.map((s) => ({
        ...s,
        sugar:
          Math.round(
            s.meals.reduce(
              (sum, m) => sum + Number((m as MealLog & { sugar?: number }).sugar || 0),
              0
            ) * 10
          ) / 10,
      })),
    [baseSummaries]
  );

  const streak = useMemo(() => calculateStreak(baseSummaries), [baseSummaries]);
  const reversedSummaries = useMemo(() => [...summaries].reverse(), [summaries]);

  const meta: Record<MetricKey, { label: string; unit: string; color: string; target: number }> = {
    calories: { label: "แคลอรี่", unit: "kcal", color: "#16a36c", target: goals.daily_calories },
    protein: { label: "โปรตีน", unit: "g", color: "#c26a2e", target: goals.daily_protein },
    sodium: { label: "โซเดียม", unit: "mg", color: "#64748b", target: goals.daily_sodium },
    sugar: { label: "น้ำตาล", unit: "g", color: "#111614", target: sugarGoal },
  };

  function toggleMetric(key: MetricKey) {
    setActiveMetrics((prev) => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev;
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
  }

  const isSingle = activeMetrics.length === 1;
  const W = 620, H = 220, padL = 38, padR = 16, padT = 22, padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const n = summaries.length;
  const stepLabel = n > 10 ? 5 : 1;

  const maxVal = useMemo(() => {
    if (isSingle) {
      const k = activeMetrics[0];
      return Math.max(meta[k].target * 1.25, ...summaries.map((s) => s[k]), 10);
    }
    const allPcts = activeMetrics.flatMap((k) =>
      summaries.map((s) => (s[k] / Math.max(1, meta[k].target)) * 100)
    );
    return Math.max(120, ...allPcts) * 1.08;
  }, [activeMetrics, isSingle, summaries, goals]);

  const refVal = isSingle ? meta[activeMetrics[0]].target : 100;
  const refY = padT + plotH - (refVal / maxVal) * plotH;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[#111614]">
            ย้อนหลัง &amp; แนวโน้ม
          </h1>
          <p className="text-[12px] text-[#8a9490]">
            สรุปแคลอรี่ โปรตีน โซเดียม และน้ำตาล
          </p>
        </div>

        <div className="inline-flex rounded-full bg-[#f1f4f2] p-1">
          <button
            type="button"
            onClick={() => setRangeDays(7)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              rangeDays === 7 ? "bg-white text-[#111614] shadow-xs" : "text-[#4b5551]"
            }`}
          >
            7 วัน
          </button>
          <button
            type="button"
            onClick={() => setRangeDays(30)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              rangeDays === 30 ? "bg-white text-[#111614] shadow-xs" : "text-[#4b5551]"
            }`}
          >
            30 วัน
          </button>
        </div>
      </div>

      {/* Streak Card */}
      <div
        className="flex items-center justify-between rounded-[20px] border border-white/10 p-5 text-white shadow-[0_12px_30px_rgba(15,21,19,0.22)]"
        style={{
          background:
            "radial-gradient(circle at 90% 10%, rgba(52, 211, 153, 0.22), transparent 55%), #0f1513",
        }}
      >
        <div>
          <p className="text-xs text-white/70">วินัยต่อเนื่อง (Streak)</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[36px] font-bold leading-none tabular-nums">
              {streak}
            </span>
            <span className="text-[13px] font-semibold text-white/85">
              วันติดกัน
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-white/65">
            แคล ≤ {goals.daily_calories.toLocaleString()} · โซเดียม ≤{" "}
            {goals.daily_sodium.toLocaleString()} mg
          </p>
        </div>
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
          <TrendingUp className="h-5 w-5 text-[#34d399]" />
        </div>
      </div>

      {/* Unified Interactive Spline Chart */}
      <div className="rounded-[20px] border border-[#e4e9e6] bg-white p-4 shadow-[0_1px_2px_rgba(17,22,20,0.04),0_8px_24px_rgba(17,22,20,0.04)]">
        <div className="mb-1">
          <h2 className="text-[14px] font-bold text-[#111614]">
            เปรียบเทียบสารอาหารรายวัน
          </h2>
          <p className="text-[11px] text-[#8a9490]">
            {isSingle
              ? `เส้นประ = เป้าหมาย ${meta[activeMetrics[0]].label} (${meta[activeMetrics[0]].target.toLocaleString()} ${meta[activeMetrics[0]].unit})`
              : "เปรียบเทียบเป็น % ของเป้าหมายแต่ละตัว (เส้นประ = 100%)"}
          </p>
        </div>

        <div className="my-3 flex flex-wrap gap-2">
          {METRIC_ORDER.map((k) => {
            const on = activeMetrics.includes(k);
            const m = meta[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleMetric(k)}
                style={{
                  borderColor: on ? m.color : "#e4e9e6",
                  color: on ? "#111614" : "#8a9490",
                }}
                className="tap-bounce inline-flex items-center gap-1.5 rounded-full border-[1.5px] bg-white px-3 py-1.5 text-xs font-semibold transition"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: m.color, opacity: on ? 1 : 0.25 }}
                />
                {m.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="h-52 animate-pulse rounded-xl bg-[#f1f4f2]" />
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            <defs>
              {activeMetrics.map((k) => (
                <linearGradient key={k} id={`grad-${k}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={meta[k].color} stopOpacity={isSingle ? 0.22 : 0.12} />
                  <stop offset="100%" stopColor={meta[k].color} stopOpacity="0.01" />
                </linearGradient>
              ))}
            </defs>

            {[0, 0.33, 0.66, 1].map((f) => {
              const gy = padT + plotH * f;
              const lbl = Math.round(maxVal * (1 - f));
              return (
                <g key={f}>
                  <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="#edf1ef" strokeWidth="1" />
                  <text x={padL - 6} y={gy + 3} textAnchor="end" fontSize="9.5" fill="#8a9490">
                    {isSingle ? lbl.toLocaleString() : `${lbl}%`}
                  </text>
                </g>
              );
            })}

            <line
              x1={padL}
              y1={refY}
              x2={W - padR}
              y2={refY}
              stroke="#4b5551"
              strokeWidth="1.2"
              strokeDasharray="5 5"
            />

            {activeMetrics.map((k) => {
              const m = meta[k];
              const pts = summaries.map((s, i) => {
                const v = isSingle ? s[k] : Math.round((s[k] / Math.max(1, m.target)) * 100);
                return {
                  x: padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW),
                  y: padT + plotH - (v / maxVal) * plotH,
                  raw: s[k],
                  pct: Math.round((s[k] / Math.max(1, m.target)) * 100),
                  date: s.date,
                  hasMeals: s.meals.length > 0,
                };
              });
              const lineD = smoothPath(pts, padT, padT + plotH);
              const areaD = `${lineD} L ${pts[pts.length - 1].x.toFixed(1)} ${padT + plotH} L ${pts[0].x.toFixed(1)} ${padT + plotH} Z`;
              return (
                <g key={k}>
                  <path d={areaD} fill={`url(#grad-${k})`} />
                  <path
                    d={lineD}
                    fill="none"
                    stroke={m.color}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {pts.map((p) => {
                    if (n > 14 && !p.hasMeals) return null;
                    return (
                      <g key={`${k}-${p.date}`}>
                        {isSingle && n <= 7 && p.hasMeals && (
                          <text
                            x={p.x}
                            y={p.y - 9}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="600"
                            fill={m.color}
                          >
                            {p.raw.toLocaleString()}
                          </text>
                        )}
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={isSingle ? 4.5 : 3.8}
                          fill="#fff"
                          stroke={p.hasMeals ? m.color : "#cbd5d1"}
                          strokeWidth="2.2"
                        >
                          <title>
                            {`${formatThaiDate(p.date)} · ${m.label}: ${p.raw.toLocaleString()} ${m.unit} (${p.pct}%)`}
                          </title>
                        </circle>
                      </g>
                    );
                  })}
                </g>
              );
            })}

            {summaries.map((s, i) => {
              if (i % stepLabel !== 0) return null;
              const x = padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
              return (
                <text key={s.date} x={x} y={H - 8} textAnchor="middle" fontSize="10" fill="#8a9490">
                  {formatThaiDate(s.date)}
                </text>
              );
            })}
          </svg>
        )}
      </div>

      {/* Expandable Daily List */}
      <div className="space-y-2">
        <h2 className="px-0.5 text-[14px] font-bold text-[#111614]">
          สรุปรายวันย้อนหลัง ({rangeDays} วัน)
        </h2>
        {reversedSummaries.map((day) => {
          const isOpen = expandedDate === day.date;
          const hasMeals = day.meals.length > 0;
          return (
            <div
              key={day.date}
              className="overflow-hidden rounded-[16px] border border-[#e4e9e6] bg-white"
            >
              <button
                type="button"
                onClick={() => setExpandedDate(isOpen ? null : day.date)}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-[#fafcfb]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: !hasMeals
                        ? "#d1d5db"
                        : day.isOnTrack
                          ? "#16a36c"
                          : "#dc2626",
                    }}
                  />
                  <div>
                    <p className="text-[13px] font-semibold text-[#111614]">
                      {formatThaiDate(day.date, "full")}
                    </p>
                    <p className="text-[11px] text-[#8a9490]">
                      {hasMeals
                        ? `${day.meals.length} มื้อ · โปรตีน ${day.protein} g · น้ำตาล ${day.sugar} g`
                        : "ไม่มีบันทึก"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="text-right tabular-nums">
                    <p className={`text-[12.5px] font-bold ${hasMeals && day.calories > goals.daily_calories ? "text-[#dc2626]" : "text-[#111614]"}`}>
                      {day.calories.toLocaleString()} kcal
                    </p>
                    <p className={`text-[11px] ${hasMeals && day.sodium > goals.daily_sodium ? "text-[#dc2626]" : "text-[#8a9490]"}`}>
                      {day.sodium.toLocaleString()} mg Na
                    </p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-[#8a9490]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#8a9490]" />
                  )}
                </div>
              </button>
              {isOpen && (
                <div className="border-t border-[#e4e9e6] bg-[#f9faf9] px-3.5 py-2.5">
                  {!hasMeals ? (
                    <p className="text-xs text-[#8a9490]">ไม่มีรายการอาหาร</p>
                  ) : (
                    <div className="divide-y divide-[#e4e9e6]">
                      {day.meals.map((m) => (
                        <div key={m.id} className="flex items-center justify-between gap-2 py-2 text-xs first:pt-0 last:pb-0">
                          <div>
                            <p className="font-semibold text-[#111614]">{m.food_name}</p>
                            <p className="text-[11px] text-[#8a9490]">{formatThaiTime(m.created_at)}</p>
                          </div>
                          <span className="shrink-0 text-[#4b5551] tabular-nums">
                            {m.calories} kcal · {m.sodium} mg
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
