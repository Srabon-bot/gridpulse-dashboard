import Link from "next/link";
import { Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface px-6 py-10 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-accent-tint text-accent">
        <Search className="size-6" aria-hidden="true" />
      </span>
      <h1 className="mt-4 font-display text-xl font-semibold">Station not found</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        There is no station with that ID in the GridPulse network. It may have been mistyped.
      </p>
      <Link
        href="/"
        className="mt-5 inline-block rounded-lg bg-accent-deep px-4 py-2 text-sm font-semibold text-white hover:bg-accent"
      >
        Back to overview
      </Link>
    </div>
  );
}
