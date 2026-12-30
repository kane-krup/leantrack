"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Camera, Plus, Trash2, Settings2, X, Loader2 } from "lucide-react";
import { Goals, MealLog } from "@/lib/types";
import {
  fetchGoals,
  updateGoals,
  fetchMealsByDate,
  addMealLog,
  deleteMealLog,
} from "@/lib/storage";
import { getLocalDateString, shiftDate, formatThaiTime } from "@/lib/date";

function thaiShortDow(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"][new Date(y, m - 1, d).getDay()];
}

function formatNumericDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

function launchCelebration() {
  if (typeof window === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:80;";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#16a36c", "#34d399", "#c26a2e", "#64748b", "#111614", "#fbbf24"];
  const parts = Array.from({ length: 48 }, () => ({
    x: canvas.width * (0.2 + Math.random() * 0.6),
    y: canvas.height * 0.32,
    vx: (Math.random() - 0.5) * 9,
    vy: -Math.random() * 10 - 3,
    size: 5 + Math.random() * 5,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI,
    vrot: (Math.random() - 0.5) * 0.2,
    alpha: 1,
  }));
  let frame = 0;
  function tick() {
    frame++;
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    parts.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.rot += p.vrot;
      p.alpha = Math.max(0, 1 - frame / 85);
      ctx!.save();
      ctx!.globalAlpha = p.alpha;
      ctx!.translate(p.x, p.y);
      ctx!.rotate(p.rot);
      ctx!.fillStyle = p.color;
      ctx!.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx!.restore();
    });
    if (frame < 88) requestAnimationFrame(tick);
    else canvas.remove();
  }
  requestAnimationFrame(tick);
}

function DonutRing({ pct, color, animated }: { pct: number; color: string; animated: boolean }) {
  const r = 27;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const targetOffset = c - (clamped / 100) * c;
  return (
    <svg width="68" height="68" viewBox="0 0 68 68" className="-rotate-90">
      <circle cx="34" cy="34" r={r} fill="none" stroke="#edf1ef" strokeWidth="6.5" />
      <circle
        cx="34"
        cy="34"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeDasharray={c.toFixed(1)}
        strokeDashoffset={animated ? targetOffset.toFixed(1) : c.toFixed(1)}
        className="ring-anim"
      />
    </svg>
  );
}

export default function TodayPage() {
  const today = getLocalDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [goals, setGoals] = useState<Goals>({
    id: "demo-goals-1",
    daily_calories: 1800,
    daily_protein: 120,
    daily_sodium: 2000,
  });
  const [dailySugarGoal, setDailySugarGoal] = useState(24);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [animated, setAnimated] = useState(false);

  // Modals
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealLog | null>(null);

  // Quick Add / Edit Form
  const [qaName, setQaName] = useState("");
  const [qaCal, setQaCal] = useState("");
  const [qaPro, setQaPro] = useState("");
  const [qaSod, setQaSod] = useState("");
  const [qaSug, setQaSug] = useState("");
  const [qaNote, setQaNote] = useState("");

  // Goals Form
  const [gCal, setGCal] = useState("1800");
  const [gPro, setGPro] = useState("120");
  const [gSod, setGSod] = useState("2000");
  const [gSug, setGSug] = useState("24");

  // AI Scanner state
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [scanPreview, setScanPreview] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [scanHint, setScanHint] = useState("");
  const [scanResult, setScanResult] = useState<{
    name: string;
    calories: string;
    protein: string;
    sodium: string;
    sugar: string;
    note: string;
  } | null>(null);

  const celebratedRef = useRef<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    setLoading(true);
    setAnimated(false);
    try {
      const [g, m] = await Promise.all([
        fetchGoals(),
        fetchMealsByDate(selectedDate),
      ]);
      setGoals(g);
      setMeals(m);
    } finally {
      setLoading(false);
      requestAnimationFrame(() => requestAnimationFrame(() => setAnimated(true)));
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalCalories = meals.reduce((s, m) => s + Number(m.calories || 0), 0);
  const totalProtein = Math.round(meals.reduce((s, m) => s + Number(m.protein || 0), 0) * 10) / 10;
  const totalSodium = meals.reduce((s, m) => s + Number(m.sodium || 0), 0);
  const totalSugar = Math.round(
    meals.reduce((s, m) => s + Number((m as MealLog & { sugar?: number }).sugar || 0), 0) * 10
  ) / 10;

  const calLeft = goals.daily_calories - totalCalories;
  const calOver = totalCalories > goals.daily_calories;
  const calPct = Math.min(100, Math.round((totalCalories / Math.max(1, goals.daily_calories)) * 100));

  const proLeft = Math.max(0, Math.round((goals.daily_protein - totalProtein) * 10) / 10);
  const proPct = Math.min(100, Math.round((totalProtein / Math.max(1, goals.daily_protein)) * 100));

  const sodLeft = Math.max(0, goals.daily_sodium - totalSodium);
  const sodOver = totalSodium > goals.daily_sodium;
  const sodPct = Math.min(100, Math.round((totalSodium / Math.max(1, goals.daily_sodium)) * 100));

  const sugLeft = Math.max(0, Math.round((dailySugarGoal - totalSugar) * 10) / 10);
  const sugOver = totalSugar > dailySugarGoal;
  const sugPct = Math.min(100, Math.round((totalSugar / Math.max(1, dailySugarGoal)) * 100));

  useEffect(() => {
    if (meals.length > 0 && totalProtein >= goals.daily_protein && !celebratedRef.current.has(selectedDate + "-pro")) {
      celebratedRef.current.add(selectedDate + "-pro");
      launchCelebration();
    }
  }, [meals.length, totalProtein, goals.daily_protein, selectedDate]);

  const arcR = 76;
  const halfC = Math.PI * arcR;
  const arcOffset = halfC - (calPct / 100) * halfC;

  const weekDates = Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 6));

  function openGoalsModal() {
    setGCal(String(goals.daily_calories));
    setGPro(String(goals.daily_protein));
    setGSod(String(goals.daily_sodium));
    setGSug(String(dailySugarGoal));
    setGoalsOpen(true);
  }

  async function handleSaveGoals(e: React.FormEvent) {
    e.preventDefault();
    const saved = await updateGoals({
      id: goals.id,
      daily_calories: Math.max(500, Number(gCal) || 1800),
      daily_protein: Math.max(0, Number(gPro) || 120),
      daily_sodium: Math.max(500, Number(gSod) || 2000),
    });
    setGoals(saved);
    setDailySugarGoal(Math.max(5, Number(gSug) || 24));
    setGoalsOpen(false);
  }

  function openQuickAdd() {
    setEditingMeal(null);
    setQaName("");
    setQaCal("");
    setQaPro("");
    setQaSod("");
    setQaSug("");
    setQaNote("");
    setQuickOpen(true);
  }

  function openEditMeal(m: MealLog) {
    setEditingMeal(m);
    setQaName(m.food_name);
    setQaCal(String(m.calories));
    setQaPro(String(m.protein));
    setQaSod(String(m.sodium));
    setQaSug(String((m as MealLog & { sugar?: number }).sugar ?? 0));
    setQaNote(m.note || "");
    setQuickOpen(true);
  }

  async function handleSaveMeal(e: React.FormEvent) {
    e.preventDefault();
    if (!qaName.trim()) return;
    if (editingMeal) {
      await deleteMealLog(editingMeal.id);
    }
    const created = await addMealLog({
      log_date: selectedDate,
      food_name: qaName.trim(),
      calories: Number(qaCal) || 0,
      protein: Number(qaPro) || 0,
      sodium: Number(qaSod) || 0,
      note: qaNote.trim() || undefined,
    });
    setMeals((prev) => [
      { ...created, sugar: Number(qaSug) || 0 } as MealLog,
      ...prev.filter((x) => x.id !== editingMeal?.id),
    ]);
    setQuickOpen(false);
  }

  async function handleDelete(id: string) {
    setMeals((prev) => prev.filter((m) => m.id !== id));
    await deleteMealLog(id);
  }

  const [scanMimeType, setScanMimeType] = useState("image/jpeg");

  async function runAnalyze() {
    if (!scanPreview) return;
    setScanning(true);
    setScanError(null);
    setScanResult(null);
    try {
      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: scanPreview, mimeType: scanMimeType, hint: scanHint.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanError(data?.message || "วิเคราะห์ไม่สำเร็จ");
        return;
      }
      setScanResult({
        name: String(data.name ?? ""),
        calories: String(data.calories ?? 0),
        protein: String(data.protein ?? 0),
        sodium: String(data.sodium ?? 0),
        sugar: String(data.sugar ?? 0),
        note: String(data.note ?? ""),
      });
    } catch {
      setScanError("เชื่อมต่อ /api/analyze-food ไม่สำเร็จ");
    } finally {
      setScanning(false);
    }
  }

  function stageImage(dataUrl: string, mimeType: string) {
    setScanPreview(dataUrl);
    setScanMimeType(mimeType);
    setScanError(null);
    setScanResult(null);
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = () => stageImage(reader.result as string, file.type || "image/jpeg");
    reader.readAsDataURL(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer?.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = () => stageImage(reader.result as string, file.type || "image/jpeg");
      reader.readAsDataURL(file);
      return;
    }
    let url = e.dataTransfer?.getData("text/uri-list")?.trim();
    if (!url) {
      const html = e.dataTransfer?.getData("text/html") || "";
      const match = html.match(/src=["']([^"']+)["']/i);
      if (match) url = match[1];
    }
    if (url) stageImage(url, "image/jpeg");
  }

  async function handleSaveScan(e: React.FormEvent) {
    e.preventDefault();
    if (!scanResult || !scanResult.name.trim()) return;
    const created = await addMealLog({
      log_date: selectedDate,
      food_name: scanResult.name.trim(),
      calories: Number(scanResult.calories) || 0,
      protein: Number(scanResult.protein) || 0,
      sodium: Number(scanResult.sodium) || 0,
      note: scanResult.note.trim() || undefined,
    });
    setMeals((prev) => [
      { ...created, sugar: Number(scanResult.sugar) || 0 } as MealLog,
      ...prev,
    ]);
    setScanPreview(null);
    setScanResult(null);
    setScanOpen(false);
  }

  return (
    <div className="space-y-4">
      {/* Weekly Date Pills */}
      <div className="grid grid-cols-7 gap-1.5">
        {weekDates.map((ds) => {
          const isActive = ds === selectedDate;
          const dayNum = Number(ds.split("-")[2]);
          return (
            <button
              key={ds}
              type="button"
              onClick={() => setSelectedDate(ds)}
              className={`tap-bounce flex flex-col items-center gap-0.5 rounded-[14px] border py-2 text-center transition-all ${
                isActive
                  ? "border-transparent bg-[#16a36c] text-white shadow-[0_6px_14px_rgba(22,163,108,0.28)]"
                  : "border-transparent bg-white text-[#4b5551] hover:border-[#e4e9e6]"
              }`}
            >
              <span className={`text-[11px] font-medium ${isActive ? "text-white/90" : "text-[#8a9490]"}`}>
                {thaiShortDow(ds)}
              </span>
              <span className="text-[13px] font-bold">{dayNum}</span>
            </button>
          );
        })}
      </div>

      {/* Hero Semi-Circular Calorie Gauge */}
      <div className="grid grid-cols-[0.9fr_1.8fr_0.9fr] items-center rounded-[20px] border border-[#e4e9e6] bg-white px-3 py-5 text-center shadow-[0_1px_2px_rgba(17,22,20,0.04),0_8px_24px_rgba(17,22,20,0.04)]">
        <div>
          <div className="text-[11px] font-medium text-[#8a9490]">กินไป</div>
          <div className="text-[17px] font-bold tabular-nums tracking-tight text-[#111614]">
            {totalCalories.toLocaleString()}
          </div>
          <div className="text-[10px] text-[#8a9490]">kcal</div>
        </div>

        <div className="relative flex items-center justify-center">
          <svg viewBox="0 0 196 108" className="w-full max-w-[196px]">
            <path d="M 22 94 A 76 76 0 0 1 174 94" fill="none" stroke="#e9efec" strokeWidth="11" strokeLinecap="round" />
            <path
              d="M 22 94 A 76 76 0 0 1 174 94"
              fill="none"
              stroke={calOver ? "#dc2626" : "#16a36c"}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={halfC.toFixed(1)}
              strokeDashoffset={animated ? arcOffset.toFixed(1) : halfC.toFixed(1)}
              className="ring-anim gauge-glow"
            />
          </svg>
          <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
            <div className={`text-[26px] font-bold leading-none tabular-nums tracking-tight ${calOver ? "text-[#dc2626]" : "text-[#111614]"}`}>
              {calOver ? `+${Math.abs(calLeft).toLocaleString()}` : calLeft.toLocaleString()}
            </div>
            <div className="mt-1 text-[10.5px] font-medium text-[#8a9490]">
              {calOver ? "เกินเป้าหมาย" : "แคลอรี่ที่เหลือ"}
            </div>
          </div>
        </div>

        <button type="button" onClick={openGoalsModal} className="tap-bounce flex flex-col items-center">
          <div className="flex items-center gap-1 text-[11px] font-medium text-[#8a9490]">
            เป้าหมาย <Settings2 className="h-3 w-3" />
          </div>
          <div className="text-[17px] font-bold tabular-nums tracking-tight text-[#111614]">
            {goals.daily_calories.toLocaleString()}
          </div>
          <div className="text-[10px] text-[#8a9490]">kcal</div>
        </button>
      </div>

      {/* Alert Pills */}
      {(sodOver || sugOver) && (
        <div className="flex flex-wrap justify-center gap-2">
          {sodOver && (
            <span className="rounded-full border border-[#f7c7c5] bg-[#feeceb] px-3 py-1.5 text-[11.5px] font-semibold text-[#b91c1c] tabular-nums">
              โซเดียมเกิน {(totalSodium - goals.daily_sodium).toLocaleString()} mg
            </span>
          )}
          {sugOver && (
            <span className="rounded-full border border-[#f6d8a8] bg-[#fdf3e4] px-3 py-1.5 text-[11.5px] font-semibold text-[#b45309] tabular-nums">
              น้ำตาลเกิน {Math.round((totalSugar - dailySugarGoal) * 10) / 10} g
            </span>
          )}
        </div>
      )}

      {/* 3 Macro Donut Rings */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-[18px] border border-[#e4e9e6] bg-white px-2 py-3.5 text-center shadow-xs">
          <div className="relative mx-auto mb-2 h-[68px] w-[68px]">
            <DonutRing pct={proPct} color="#c26a2e" animated={animated} />
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className="text-[14px] font-bold tabular-nums">{proLeft}</span>
              <span className="mt-0.5 text-[9px] text-[#8a9490]">เหลือ g</span>
            </div>
          </div>
          <div className="text-[12px] font-semibold text-[#c26a2e]">โปรตีน</div>
          <div className="mt-0.5 text-[10.5px] text-[#8a9490] tabular-nums">{totalProtein} / {goals.daily_protein} g</div>
        </div>

        <div className="rounded-[18px] border border-[#e4e9e6] bg-white px-2 py-3.5 text-center shadow-xs">
          <div className="relative mx-auto mb-2 h-[68px] w-[68px]">
            <DonutRing pct={sodPct} color={sodOver ? "#dc2626" : "#64748b"} animated={animated} />
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className={`text-[14px] font-bold tabular-nums ${sodOver ? "text-[#dc2626]" : "text-[#111614]"}`}>
                {sodOver ? "100+%" : sodLeft}
              </span>
              <span className="mt-0.5 text-[9px] text-[#8a9490]">
                {sodOver ? `เกิน ${(totalSodium - goals.daily_sodium).toLocaleString()}` : "เหลือ mg"}
              </span>
            </div>
          </div>
          <div className="text-[12px] font-semibold text-[#64748b]">โซเดียม</div>
          <div className="mt-0.5 text-[10.5px] text-[#8a9490] tabular-nums">{totalSodium.toLocaleString()} / {goals.daily_sodium.toLocaleString()}</div>
        </div>

        <div className="rounded-[18px] border border-[#e4e9e6] bg-white px-2 py-3.5 text-center shadow-xs">
          <div className="relative mx-auto mb-2 h-[68px] w-[68px]">
            <DonutRing pct={sugPct} color={sugOver ? "#dc2626" : "#111614"} animated={animated} />
            <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
              <span className={`text-[14px] font-bold tabular-nums ${sugOver ? "text-[#dc2626]" : "text-[#111614]"}`}>
                {sugOver ? "100+%" : sugLeft}
              </span>
              <span className="mt-0.5 text-[9px] text-[#8a9490]">
                {sugOver ? `เกิน ${Math.round((totalSugar - dailySugarGoal) * 10) / 10} g` : "เหลือ g"}
              </span>
            </div>
          </div>
          <div className="text-[12px] font-semibold text-[#111614]">น้ำตาล</div>
          <div className="mt-0.5 text-[10.5px] text-[#8a9490] tabular-nums">{totalSugar} / {dailySugarGoal} g</div>
        </div>
      </div>

      {/* Icon-Only Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setScanOpen(true)}
          aria-label="สแกนอาหาร AI"
          className="tap-bounce flex h-12 items-center justify-center rounded-[14px] bg-[#16a36c] text-white shadow-[0_4px_12px_rgba(22,163,108,0.22)] transition hover:bg-[#128b5b]"
        >
          <Camera className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={openQuickAdd}
          aria-label="เพิ่มรายการอาหาร"
          className="tap-bounce flex h-12 items-center justify-center rounded-[14px] border border-[#e4e9e6] bg-white text-[#111614] transition hover:bg-[#f1f4f2]"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* Meal List */}
      <div>
        <div className="mb-2.5 flex items-center justify-between px-0.5">
          <h2 className="text-[14px] font-bold text-[#111614]">รายการอาหาร</h2>
          <span className="text-[12px] text-[#8a9490] tabular-nums">{formatNumericDate(selectedDate)}</span>
        </div>

        {loading ? (
          <div className="space-y-2">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-[16px] bg-white/70" />
            ))}
          </div>
        ) : meals.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-[#cfd7d3] bg-white py-10 text-center text-[13px] text-[#8a9490]">
            ยังไม่มีรายการอาหารในวันนี้
          </div>
        ) : (
          <div className="space-y-2">
            {meals.map((m) => (
              <div
                key={m.id}
                onClick={() => openEditMeal(m)}
                className="tap-bounce flex cursor-pointer items-center gap-3 rounded-[16px] border border-[#e4e9e6] bg-white px-3.5 py-3 shadow-xs transition hover:border-[#c8d4ce]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13.5px] font-semibold text-[#111614]">
                      {m.food_name}
                    </span>
                    <span className="shrink-0 text-[11px] text-[#8a9490] tabular-nums">
                      {formatThaiTime(m.created_at)}
                    </span>
                  </div>
                  {m.note && (
                    <p className="truncate text-[11.5px] text-[#8a9490]">{m.note}</p>
                  )}
                  <div className="mt-1 flex flex-wrap gap-2.5 text-[11.5px] text-[#4b5551] tabular-nums">
                    <span className="font-bold text-[#111614]">{m.calories.toLocaleString()} kcal</span>
                    <span className="text-[#c26a2e]">โปรตีน {m.protein} g</span>
                    <span className={m.sodium >= 800 ? "text-[#dc2626]" : "text-[#64748b]"}>
                      โซเดียม {m.sodium.toLocaleString()} mg
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(m.id);
                  }}
                  aria-label="ลบ"
                  className="rounded-lg p-2 text-[#8a9490] transition hover:bg-[#feeceb] hover:text-[#dc2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: AI Scan Popup */}
      {scanOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[20px] bg-white p-5 shadow-xl">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">สแกนอาหาร AI</h3>
              <button type="button" onClick={() => setScanOpen(false)} className="rounded-lg p-1.5 text-[#8a9490] hover:bg-[#f1f4f2]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleFileInput} className="hidden" />
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileInput} className="hidden" />

            {!scanPreview ? (
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className={`rounded-[18px] border-2 border-dashed p-8 text-center transition ${
                  dragOver ? "border-[#16a36c] bg-[#e7f6ef]" : "border-[#c8d4ce] bg-[#fafcfb]"
                }`}
              >
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e7f6ef] text-[#16a36c]">
                  <Camera className="h-6 w-6" />
                </div>
                <p className="text-[14px] font-bold">เลือกรูปหรือลากรูปมาวางที่นี่</p>
                <div className="mt-4 flex justify-center gap-2">
                  <button type="button" onClick={() => cameraInputRef.current?.click()} className="rounded-xl bg-[#16a36c] px-4 py-2 text-[13px] font-semibold text-white">
                    ถ่ายรูป
                  </button>
                  <button type="button" onClick={() => fileInputRef.current?.click()} className="rounded-xl border border-[#e4e9e6] bg-white px-4 py-2 text-[13px] font-semibold">
                    อัปโหลด
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-[16px] border border-[#e4e9e6]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={scanPreview} alt="preview" className="max-h-60 w-full object-cover" />
                  {scanning && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/50 text-white backdrop-blur-xs">
                      <Loader2 className="h-7 w-7 animate-spin text-[#34d399]" />
                      <span className="text-xs font-semibold">กำลังวิเคราะห์ด้วย AI...</span>
                    </div>
                  )}
                </div>

                {!scanResult && !scanning && (
                  <div className="space-y-2.5">
                    <input
                      type="text"
                      value={scanHint}
                      onChange={(e) => setScanHint(e.target.value)}
                      placeholder="อธิบายเพิ่มเติมให้ AI (ไม่บังคับ) เช่น ไก่ทอดไม่หนัง / ไม่ซดน้ำซุป"
                      className="w-full rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-[13px] outline-none focus:border-[#16a36c] focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={runAnalyze}
                      className="w-full rounded-xl bg-[#16a36c] py-2.5 text-sm font-semibold text-white shadow-[0_4px_12px_rgba(22,163,108,0.22)] transition hover:bg-[#128b5b]"
                    >
                      วิเคราะห์ด้วย AI
                    </button>
                  </div>
                )}

                <button type="button" onClick={() => { setScanPreview(null); setScanResult(null); setScanError(null); setScanHint(""); }} className="text-xs font-semibold text-[#8a9490] hover:text-[#111614]">
                  เปลี่ยนรูป
                </button>
              </div>
            )}

            {scanError && (
              <div className="mt-3 rounded-xl border border-[#f7c7c5] bg-[#feeceb] p-3 text-xs text-[#b91c1c]">
                {scanError}
              </div>
            )}

            {scanResult && !scanning && (
              <form onSubmit={handleSaveScan} className="mt-3 space-y-2.5">
                <input required value={scanResult.name} onChange={(e) => setScanResult({ ...scanResult, name: e.target.value })} placeholder="ชื่อเมนู" className="w-full rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2 text-sm outline-none focus:border-[#16a36c]" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" value={scanResult.calories} onChange={(e) => setScanResult({ ...scanResult, calories: e.target.value })} placeholder="แคลอรี่" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2 text-sm" />
                  <input type="number" step="0.1" value={scanResult.protein} onChange={(e) => setScanResult({ ...scanResult, protein: e.target.value })} placeholder="โปรตีน (g)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2 text-sm" />
                  <input type="number" value={scanResult.sodium} onChange={(e) => setScanResult({ ...scanResult, sodium: e.target.value })} placeholder="โซเดียม (mg)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2 text-sm" />
                  <input type="number" step="0.1" value={scanResult.sugar} onChange={(e) => setScanResult({ ...scanResult, sugar: e.target.value })} placeholder="น้ำตาล (g)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2 text-sm" />
                </div>
                <input value={scanResult.note} onChange={(e) => setScanResult({ ...scanResult, note: e.target.value })} placeholder="หมายเหตุ" className="w-full rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2 text-sm" />
                <button type="submit" className="w-full rounded-xl bg-[#16a36c] py-2.5 text-sm font-semibold text-white">
                  เพิ่มเข้าวันนี้
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal: Quick Add / Edit */}
      {quickOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[20px] bg-white p-5 shadow-xl">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">{editingMeal ? "แก้ไขรายการอาหาร" : "เพิ่มรายการอาหาร"}</h3>
              <button type="button" onClick={() => setQuickOpen(false)} className="rounded-lg p-1.5 text-[#8a9490] hover:bg-[#f1f4f2]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveMeal} className="space-y-2.5">
              <input required value={qaName} onChange={(e) => setQaName(e.target.value)} placeholder="ชื่อเมนูอาหาร *" className="w-full rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm outline-none focus:border-[#16a36c]" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={qaCal} onChange={(e) => setQaCal(e.target.value)} placeholder="แคลอรี่ (kcal)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
                <input type="number" step="0.1" value={qaPro} onChange={(e) => setQaPro(e.target.value)} placeholder="โปรตีน (g)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
                <input type="number" value={qaSod} onChange={(e) => setQaSod(e.target.value)} placeholder="โซเดียม (mg)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
                <input type="number" step="0.1" value={qaSug} onChange={(e) => setQaSug(e.target.value)} placeholder="น้ำตาล (g)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
              </div>
              <input value={qaNote} onChange={(e) => setQaNote(e.target.value)} placeholder="หมายเหตุ (ไม่บังคับ)" className="w-full rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setQuickOpen(false)} className="flex-1 rounded-xl border border-[#e4e9e6] py-2.5 text-sm font-semibold">ยกเลิก</button>
                <button type="submit" className="flex-1 rounded-xl bg-[#16a36c] py-2.5 text-sm font-semibold text-white">
                  {editingMeal ? "บันทึกการแก้ไข" : "เพิ่มเข้าวันนี้"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Goals */}
      {goalsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-[20px] bg-white p-5 shadow-xl">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">ตั้งค่าเป้าหมายรายวัน</h3>
              <button type="button" onClick={() => setGoalsOpen(false)} className="rounded-lg p-1.5 text-[#8a9490] hover:bg-[#f1f4f2]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveGoals} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input type="number" value={gCal} onChange={(e) => setGCal(e.target.value)} placeholder="แคลอรี่ (kcal)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
                <input type="number" value={gPro} onChange={(e) => setGPro(e.target.value)} placeholder="โปรตีน (g)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
                <input type="number" value={gSod} onChange={(e) => setGSod(e.target.value)} placeholder="โซเดียม (mg)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
                <input type="number" value={gSug} onChange={(e) => setGSug(e.target.value)} placeholder="น้ำตาล (g)" className="rounded-xl border border-[#e4e9e6] bg-[#f9faf9] px-3 py-2.5 text-sm" />
              </div>
              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setGoalsOpen(false)} className="flex-1 rounded-xl border border-[#e4e9e6] py-2.5 text-sm font-semibold">ยกเลิก</button>
                <button type="submit" className="flex-1 rounded-xl bg-[#16a36c] py-2.5 text-sm font-semibold text-white">บันทึกเป้าหมาย</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
