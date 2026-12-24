import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { formatDeltaPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Period-over-period change. `null` means there is no earlier data in
 * the export — shown honestly instead of inventing a comparison.
 * `invertGood` flips the meaning (e.g. for fault counts, down is good).
 */
export function Delta({
  ratio,
  invertGood = false,
  className,
}: {
  ratio: number | null;
  invertGood?: boolean;
  className?: string;
}) {
  if (ratio === null) {
    return (
      <span className={cn("inline-flex items-center gap-1 text-xs font-medium text-ink-faint", className)}>
        <Minus className="size-3.5" aria-hidden="true" /> no earlier data
      </span>
    );
  }
  const flat = Math.abs(ratio) < 0.0005;
  const up = ratio > 0;
  const good = flat ? null : invertGood ? !up : up;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-xs font-semibold tnum",
        good === null && "bg-low-tint text-low",
        good === true && "bg-accent-tint text-accent",
        good === false && "bg-crit-tint text-crit",
        className,
      )}
    >
      <Icon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
      {formatDeltaPct(ratio)}
      <span className="sr-only">versus previous period</span>
    </span>
  );
}
