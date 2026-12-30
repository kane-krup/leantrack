"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BarChart3, Plus } from "lucide-react";

const navItems = [
  { href: "/", label: "วันนี้", icon: Home },
  { href: "/history", label: "ย้อนหลัง", icon: BarChart3 },
];

export function Navigation() {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[#e4e9e6] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-[60px] max-w-3xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-[30px] w-[30px] items-center justify-center rounded-[9px] bg-[#111614] text-white">
              <Plus className="h-4 w-4 stroke-[2.2]" />
            </div>
            <span className="text-base font-bold tracking-tight text-[#111614]">
              KANE
            </span>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full bg-[#f1f4f2] p-1 md:flex">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all ${
                    isActive
                      ? "bg-white text-[#111614] shadow-xs"
                      : "text-[#4b5551] hover:text-[#111614]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="w-[30px]" />
        </div>
      </header>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#e4e9e6] bg-white/95 backdrop-blur-md md:hidden">
        <div className="grid grid-cols-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${
                  isActive ? "text-[#16a36c]" : "text-[#8a9490]"
                }`}
              >
                <div
                  className={`flex h-7 w-12 items-center justify-center rounded-full ${
                    isActive ? "bg-[#e7f6ef]" : "bg-transparent"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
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
