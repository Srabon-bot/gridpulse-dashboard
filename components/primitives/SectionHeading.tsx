import { cn } from "@/lib/utils";

/**
 * Quiet section heading. Priority is encoded by size and position, not
 * by announcing the question: the headline states a finding computed
 * from the data behind the section. The mapping from the brief's three
 * questions to these sections is documented in NOTES.md.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  detail,
  emphasis = false,
}: {
  index: string;
  eyebrow: string;
  title: string;
  detail?: React.ReactNode;
  /** Q1 gets the dominant headline; later sections step down. */
  emphasis?: boolean;
}) {
  return (
    <div className="mb-5">
      <p className="flex items-baseline gap-2 text-[13px] font-medium text-ink-faint">
        <span className="font-mono tnum" aria-hidden="true">
          {index}
        </span>
        <span aria-hidden="true">·</span>
        <span>{eyebrow}</span>
      </p>
      <h2
        className={cn(
          "mt-1.5 font-display leading-tight font-semibold tracking-tight text-ink",
          emphasis ? "text-[32px]" : "text-[24px]",
        )}
      >
        {title}
      </h2>
      {detail && <div className="mt-2 text-sm leading-relaxed text-ink-soft">{detail}</div>}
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
