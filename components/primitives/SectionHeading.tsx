"use client";

import * as Tooltip from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

/**
 * Quiet section heading. Priority is encoded by size and position, not
 * by announcing the question: the headline states a finding computed
 * from the data behind the section.
 *
 * The brief's literal question for this section is one hover/focus
 * away (dotted underline = "defined term" scent), present as
 * screen-reader and find-in-page text, but invisible at rest.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  detail,
  question,
  emphasis = false,
}: {
  index: string;
  eyebrow: string;
  title: string;
  detail?: React.ReactNode;
  /** The brief question this section answers, revealed on demand. */
  question: string;
  /** Q1 gets the dominant headline; later sections step down. */
  emphasis?: boolean;
}) {
  return (
    <div className="mb-5">
      <Tooltip.Provider delayDuration={400}>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <span
              tabIndex={0}
              aria-label={`Question ${index}: ${question}`}
              className="flex w-fit cursor-help items-baseline gap-2 text-[13px] font-medium text-ink-faint underline decoration-line-strong decoration-dotted underline-offset-4 focus-visible:rounded-sm"
            >
              <span className="font-mono tnum" aria-hidden="true">
                {index}
              </span>
              <span aria-hidden="true">·</span>
              <span>{eyebrow}</span>
            </span>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content
              side="top"
              sideOffset={6}
              className="z-50 max-w-[300px] rounded-lg bg-ink px-3 py-2 text-xs leading-relaxed text-white shadow-lg animate-[gp-pop-in_.15s_ease]"
            >
              <span className="font-semibold">Question {index} from the brief:</span> {question}
              <Tooltip.Arrow className="fill-ink" />
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </Tooltip.Provider>
      <h2
        className={cn(
          "mt-1.5 font-display leading-tight font-semibold tracking-tight text-ink",
          emphasis ? "text-[32px]" : "text-[24px]",
        )}
      >
        {title}
        <span className="sr-only"> (Question {index}: {question})</span>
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
