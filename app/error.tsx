"use client";

import Link from "next/link";
import { TriangleExclamationPoint } from "lucide-react";

/** Route-level error boundary: the page failed, but navigation still works. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface px-6 py-10 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-crit-tint text-crit">
        <TriangleExclamationPoint className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-xl font-semibold">This view could not be loaded</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        Something went wrong while preparing the dashboard. Your filters are still in the URL —
        try again, or head back to the overview.
      </p>
      {error.message && (
        <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs break-all text-ink-faint">
          {error.message}
        </p>
      )}
      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-lg bg-accent-deep px-4 py-2 text-sm font-semibold text-white hover:bg-accent"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-lg border border-line px-4 py-2 text-sm font-semibold hover:bg-surface-2"
        >
          Back to overview
        </Link>
      </div>
    </div>
  );
}
