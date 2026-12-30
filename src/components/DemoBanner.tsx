"use client";

import { Info } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase";

export function DemoBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-800">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p className="leading-relaxed">
        <strong>โหมดทดสอบ (Demo Mode):</strong> ยังไม่ได้ตั้งค่า Supabase ในไฟล์{" "}
        <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
          .env.local
        </code>{" "}
        ข้อมูลจะถูกจำลองและบันทึกไว้ในเบราว์เซอร์ของคุณชั่วคราว
      </p>
    </div>
  );
}
