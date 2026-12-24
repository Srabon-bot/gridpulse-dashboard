import { cn } from "@/lib/utils";

/**
 * Numbered section header. The overview is organized as the manager's
 * three questions, in order — the numbering encodes that sequence,
 * it is not decoration.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  intro,
  action,
}: {
  index: string;
  eyebrow: string;
  title: string;
  intro?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-2">
      <div className="min-w-0">
        <p className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-6 shrink-0 place-items-center rounded-md bg-accent-deep font-mono text-[11px] font-bold text-white tnum"
          >
            {index}
          </span>
          <span className="text-sm font-semibold text-ink-soft">{eyebrow}</span>
          <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
        </p>
        <h2 className="mt-2 font-display text-[26px] leading-tight font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {intro && <div className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">{intro}</div>}
      </div>
      {action && <div className="ml-auto">{action}</div>}
    </div>
  );
}

export function Panel({
  children,
  className,
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <section
      aria-label={ariaLabel}
      className={cn("rounded-2xl border border-line bg-surface", className)}
    >
      {children}
    </section>
  );
}
