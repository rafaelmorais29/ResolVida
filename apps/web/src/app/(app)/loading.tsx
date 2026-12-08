export default function AppLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <div className="h-2.5 w-24 animate-pulse rounded-full bg-line/[0.12]" />
        <div className="h-8 w-72 max-w-full animate-pulse rounded-xl bg-line/[0.1]" />
        <div className="h-2.5 w-full max-w-lg animate-pulse rounded-full bg-line/[0.07]" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="surface-card space-y-3 p-5"
            style={{ animationDelay: `${index * 90}ms` }}
          >
            <div className="h-2.5 w-20 animate-pulse rounded-full bg-line/[0.12]" />
            <div className="h-5 w-4/5 animate-pulse rounded-lg bg-line/[0.1]" />
            <div className="h-2.5 w-full animate-pulse rounded-full bg-line/[0.07]" />
            <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-line/[0.07]" />
          </div>
        ))}
      </div>

      <div className="surface-card space-y-3 p-5">
        <div className="h-2.5 w-28 animate-pulse rounded-full bg-line/[0.12]" />
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="flex items-center gap-3">
            <div className="h-8 w-8 animate-pulse rounded-xl bg-line/[0.08]" />
            <div className="h-2.5 flex-1 animate-pulse rounded-full bg-line/[0.07]" />
          </div>
        ))}
      </div>

      <span className="sr-only">Carregando seu Life Graph…</span>
    </div>
  );
}
