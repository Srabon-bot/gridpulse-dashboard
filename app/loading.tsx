/** Route-level loading skeleton, shown while the server aggregates data. */
export default function Loading() {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-10">
      <p className="sr-only" role="status">
        Loading dashboard…
      </p>
      <div>
        <div className="h-3 w-40 rounded bg-line" />
        <div className="mt-3 h-8 w-80 max-w-full rounded bg-line" />
        <div className="mt-4 h-64 rounded-2xl bg-line/60" />
      </div>
      <div>
        <div className="h-3 w-40 rounded bg-line" />
        <div className="mt-3 h-8 w-64 max-w-full rounded bg-line" />
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-line/60" />
          ))}
        </div>
        <div className="mt-4 h-72 rounded-2xl bg-line/60" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="h-80 rounded-2xl bg-line/60" />
        <div className="h-80 rounded-2xl bg-line/60" />
      </div>
    </div>
  );
}
