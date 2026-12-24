import Link from "next/link";
import { CircleSlash } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Deliberate empty state: says what is empty, why, and how to widen the
 * filters. "Nothing here" with a way out beats a blank panel.
 */
export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel = "Reset filters",
  className,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-10 text-center", className)}>
      <span className="grid size-11 place-items-center rounded-full bg-accent-tint text-accent">
        <CircleSlash className="size-5" aria-hidden="true" />
      </span>
      <h3 className="mt-3 font-display text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-ink-soft">{description}</p>
      {actionHref && (
        <Link
          href={actionHref}
          className="mt-4 rounded-lg bg-accent-deep px-3.5 py-2 text-sm font-medium text-white hover:bg-accent"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
