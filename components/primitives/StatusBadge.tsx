import { Circle, CircleCheck, Info, OctagonExclamationPoint, TriangleExclamationPoint } from "lucide-react";
import type { Severity } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const SEVERITY_META: Record<Severity, { label: string; Icon: typeof Info; classes: string }> = {
  critical: { label: "Critical", Icon: OctagonExclamationPoint, classes: "bg-crit-tint text-crit" },
  high: { label: "High", Icon: TriangleExclamationPoint, classes: "bg-high-tint text-high" },
  medium: { label: "Medium", Icon: TriangleExclamationPoint, classes: "bg-med-tint text-med" },
  low: { label: "Low", Icon: Circle, classes: "bg-low-tint text-low" },
};

/** Severity is always icon + text, never colour alone. */
export function SeverityBadge({ severity, className }: { severity: Severity; className?: string }) {
  const meta = SEVERITY_META[severity];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tracking-wide whitespace-nowrap uppercase",
        meta.classes,
        className,
      )}
    >
      <meta.Icon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function OkBadge({ label = "Healthy", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-accent-tint px-2 py-0.5 text-[11px] font-semibold tracking-wide text-accent uppercase",
        className,
      )}
    >
      <CircleCheck className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
      {label}
    </span>
  );
}
