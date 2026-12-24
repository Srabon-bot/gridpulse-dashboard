import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { Suspense } from "react";
import Link from "next/link";
import { Zap } from "lucide-react";
import { loadData } from "@/lib/data/raw";
import { formatDayKey } from "@/lib/format";
import { boundsFromData } from "@/lib/filters";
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
  const bounds = boundsFromData(loadData());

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
                <span className="mt-1 block text-xs font-medium text-ink-faint">
                  Dhaka charging network · Operations
                </span>
              </span>
            </Link>
            <nav
              aria-label="Sections"
              className="ml-auto hidden items-center gap-5 text-sm font-medium text-ink-soft md:flex"
            >
              <Link href="/#health" className="hover:text-accent">
                Health
              </Link>
              <Link href="/#business" className="hover:text-accent">
                Business
              </Link>
              <Link href="/#demand" className="hover:text-accent">
                Demand
              </Link>
            </nav>
            <div className="hidden text-right md:block">
              <p className="font-mono text-xs text-ink-soft tnum">
                {formatDayKey(bounds.minDay)} – {formatDayKey(bounds.maxDay)}
              </p>
              <p className="mt-0.5 text-xs text-ink-faint">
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
            <a
              href="https://github.com/Srabon-bot/gridpulse-dashboard/blob/main/NOTES.md"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-accent hover:underline"
            >
              How this page maps to the brief
            </a>
            <span className="ml-auto font-mono tnum">Export: 20 Nov – 19 Dec 2026 · times Asia/Dhaka (UTC+6)</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
