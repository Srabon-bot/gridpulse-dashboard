import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import { loadData } from "@/lib/data/raw";
import { dhakaDayKey } from "@/lib/dates";
import { formatDayKey } from "@/lib/format";
import { FilterBar } from "@/components/shell/FilterBar";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display-src",
  weight: ["500", "600", "700"],
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-src" });

export const metadata: Metadata = {
  title: "GridPulse — Dhaka EV Charging Operations",
  description:
    "Operations dashboard for a fictional EV charging network: network health, weekly business performance, and demand vs capacity across 40 Dhaka stations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const data = loadData();
  const bounds = {
    minDay: dhakaDayKey(data.periodStartMs),
    maxDay: dhakaDayKey(data.periodEndMs),
    areas: [...new Set(data.stations.map((s) => s.area))].sort(),
  };

  return (
    <html lang="en" className={`${inter.variable} ${display.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-paper text-ink font-sans">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
            <Link href="/" className="flex items-center gap-3" aria-label="GridPulse home">
              <span className="grid size-9 place-items-center rounded-lg bg-accent-deep text-white">
                <Zap className="size-5" strokeWidth={2.2} />
              </span>
              <span className="leading-none">
                <span className="block font-display text-[19px] font-bold tracking-tight">
                  GridPulse
                </span>
                <span className="mt-1 block text-[11px] font-medium tracking-[0.14em] text-ink-faint uppercase">
                  Dhaka charging network · Operations
                </span>
              </span>
            </Link>
            <div className="ml-auto hidden text-right md:block">
              <p className="font-mono text-xs text-ink-soft tnum">
                {formatDayKey(bounds.minDay)} – {formatDayKey(bounds.maxDay)}
              </p>
              <p className="mt-0.5 text-[11px] tracking-[0.12em] text-ink-faint uppercase">
                40 stations · 172 chargers · BDT · Asia/Dhaka
              </p>
            </div>
          </div>
          <Suspense fallback={<div className="border-t border-line px-6 py-3 text-sm text-ink-faint">Loading filters…</div>}>
            <FilterBar bounds={bounds} />
          </Suspense>
        </header>

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>

        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-4 text-xs text-ink-faint sm:px-6 lg:px-8">
            <span className="font-medium text-ink-soft">GridPulse (fictional)</span>
            <span>Built for the ASR Tech frontend assessment.</span>
            <span className="ml-auto font-mono tnum">Export: 20 Nov – 19 Dec 2026 · times Asia/Dhaka (UTC+6)</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
