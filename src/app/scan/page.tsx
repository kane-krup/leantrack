"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Upload,
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { addMealLog } from "@/lib/storage";
import { DemoBanner } from "@/components/DemoBanner";

interface EditableResult {
  name: string;
  calories: string;
  protein: string;
  sodium: string;
  note: string;
}

export default function ScanPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EditableResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  async function processFile(file: File) {
    setError(null);
    setResult(null);
    setSavedSuccess(false);

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setPreviewUrl(dataUrl);
      await analyzeImage(dataUrl, file.type || "image/jpeg");
    };
    reader.readAsDataURL(file);
  }

  async function analyzeImage(base64DataUrl: string, mimeType: string) {
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64DataUrl, mimeType }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || "ไม่สามารถวิเคราะห์รูปอาหารได้");
        return;
      }

      setResult({
        name: String(data.name ?? ""),
        calories: String(data.calories ?? 0),
        protein: String(data.protein ?? 0),
        sodium: String(data.sodium ?? 0),
        note: String(data.note ?? ""),
      });
    } catch {
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setAnalyzing(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = "";
  }

  function handleReset() {
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setSavedSuccess(false);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!result || !result.name.trim()) return;
    setSaving(true);
    try {
      await addMealLog({
        food_name: result.name.trim(),
        calories: Number(result.calories) || 0,
        protein: Number(result.protein) || 0,
        sodium: Number(result.sodium) || 0,
        note: result.note.trim() || undefined,
      });
      setSavedSuccess(true);
      setTimeout(() => {
        router.push("/");
      }, 700);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <DemoBanner />

      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          สแกนอาหารด้วย AI
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          ถ่ายหรืออัปโหลดรูปอาหารเพื่อให้ Gemini ประเมินแคลอรี่ โปรตีน และโซเดียม
          (ระบบไม่เก็บรูปลงเซิร์ฟเวอร์ เพื่อประหยัดพื้นที่)
        </p>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload / Camera Area */}
      {!previewUrl ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Sparkles className="h-7 w-7" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            เลือกรูปอาหารของคุณ
          </h2>
          <p className="mx-auto mt-1 max-w-xs text-xs text-slate-500">
            ถ่ายให้เห็นทั้งจานชัดเจนเพื่อการประเมินที่แม่นยำขึ้น
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Camera className="h-4 w-4" />
              ถ่ายรูปอาหาร
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Upload className="h-4 w-4" />
              อัปโหลดจากเครื่อง
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="relative aspect-[4/3] w-full bg-slate-100 sm:aspect-[16/9]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="ตัวอย่างรูปอาหาร"
              className="h-full w-full object-cover"
            />
            {analyzing && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/55 text-white backdrop-blur-xs">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
                <p className="text-sm font-semibold">
                  กำลังวิเคราะห์สารอาหารด้วย AI...
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
            <span className="text-xs font-medium text-slate-500">
              {analyzing
                ? "รอสักครู่..."
                : result
                  ? "วิเคราะห์สำเร็จ — แก้ไขตัวเลขได้ก่อนบันทึก"
                  : "เลือกรูปใหม่ได้ตลอดเวลา"}
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              เปลี่ยนรูป
            </button>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div className="flex-1">
            <p className="font-semibold">วิเคราะห์ไม่สำเร็จ</p>
            <p className="mt-0.5 text-xs text-rose-700">{error}</p>
          </div>
        </div>
      )}

      {/* Saved Success */}
      {savedSuccess && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          บันทึกเข้าวันนี้เรียบร้อย! กำลังพากลับหน้าหลัก...
        </div>
      )}

      {/* Editable Result Form */}
      {result && !analyzing && (
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              ผลวิเคราะห์จาก AI (แก้ไขได้)
            </h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              Gemini Vision
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              ชื่อเมนูอาหาร
            </label>
            <input
              type="text"
              required
              value={result.name}
              onChange={(e) => setResult({ ...result, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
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
                value={result.calories}
                onChange={(e) =>
                  setResult({ ...result, calories: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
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
                value={result.protein}
                onChange={(e) =>
                  setResult({ ...result, protein: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                โซเดียม (mg)
              </label>
              <input
                type="number"
                min={0}
                value={result.sodium}
                onChange={(e) =>
                  setResult({ ...result, sodium: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              หมายเหตุ / คำแนะนำ
            </label>
            <input
              type="text"
              value={result.note}
              onChange={(e) => setResult({ ...result, note: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={saving || savedSuccess}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {saving ? "กำลังบันทึก..." : "+ เพิ่มเข้าวันนี้"}
          </button>
        </form>
      )}
    </div>
  );
}
