"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Camera, BarChart3, Flame } from "lucide-react";

const navItems = [
  { href: "/", label: "วันนี้", icon: LayoutDashboard },
  { href: "/scan", label: "สแกนอาหาร", icon: Camera },
  { href: "/history", label: "ย้อนหลัง", icon: BarChart3 },
];

export function Navigation() {
  const pathname = usePathname();

  return (
    <>
      {/* Desktop Top Navigation Bar */}
      <header className="sticky top-0 z-30 hidden border-b border-slate-200/80 bg-white/90 backdrop-blur-md md:block">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm shadow-emerald-500/20">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold leading-tight text-slate-900">
                LeanTrack
              </span>
              <span className="block text-[11px] leading-tight text-slate-500">
                คุมแคล &amp; โซเดียม
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-emerald-600" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Compact Header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white">
            <Flame className="h-4 w-4" />
          </div>
          <span className="text-base font-bold text-slate-900">LeanTrack</span>
        </Link>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          ลดไขมัน &amp; ลดบวม
        </span>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors ${
                  isActive ? "text-emerald-600" : "text-slate-500"
                }`}
              >
                <div
                  className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
                    isActive ? "bg-emerald-50" : "bg-transparent"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
