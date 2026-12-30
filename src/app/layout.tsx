import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import { Navigation } from "@/components/Navigation";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-thai",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KANE — Nutrition & Sodium Tracker",
  description:
    "เว็บแอปติดตามการกินรายวันเพื่อลดไขมันและลดหน้าบวม (โซเดียม & น้ำตาล) พร้อม AI สแกนอาหาร",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className={notoSansThai.variable}>
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <Navigation />
        <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4 md:pb-12 md:pt-6">
          {children}
        </main>
      </body>
    </html>
  );
}
