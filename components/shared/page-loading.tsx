export type PageLoadingVariant =
  | "table"
  | "cards"
  | "charts"
  | "form"
  | "dashboard";

/** Lab-style route skeleton. One shape per page family. */
export function PageLoading({
  label,
  variant = "cards",
}: {
  label: string;
  variant?: PageLoadingVariant;
}) {
  return (
    <div aria-label={label} className="flex animate-pulse flex-col gap-6">
      <div className="space-y-2">
        {variant === "dashboard" ? (
          <div className="h-2.5 w-20 rounded-full bg-brand/20" />
        ) : null}
        <div className="h-8 w-48 rounded-md bg-muted-foreground/15" />
        <div className="h-4 w-80 max-w-full rounded-md bg-muted-foreground/15" />
      </div>

      {variant === "dashboard" ? (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="h-[260px] rounded-2xl bg-primary/90 lg:col-span-2 dark:bg-brand-soft" />
            <div className="h-[260px] rounded-xl border bg-card" />
          </div>
          <div className="grid gap-4 lg:grid-cols-7">
            <div className="h-[320px] rounded-xl border bg-card lg:col-span-4" />
            <div className="h-[320px] rounded-xl border bg-card lg:col-span-3" />
          </div>
        </>
      ) : variant === "form" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-[220px] rounded-xl border bg-card" />
          ))}
        </div>
      ) : variant === "table" ? (
        <>
          <div className="grid gap-3 lg:grid-cols-[1.05fr_1.95fr]">
            <div className="h-[188px] rounded-xl bg-primary/90 dark:bg-brand-soft" />
            <div className="grid grid-cols-2 divide-x divide-y divide-border overflow-hidden rounded-xl border bg-card">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="p-4">
                  <div className="h-2 w-16 rounded-full bg-muted-foreground/15" />
                  <div className="mt-4 h-6 w-24 rounded-md bg-muted-foreground/15" />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border bg-card p-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="h-9 flex-1 rounded-md bg-muted-foreground/10" />
              <div className="h-9 w-full rounded-md bg-muted-foreground/10 sm:w-40" />
              <div className="h-9 w-full rounded-md bg-muted-foreground/10 sm:w-40" />
            </div>
            <div className="mt-3 h-8 w-72 max-w-full rounded-md bg-muted-foreground/10" />
          </div>

          <div className="overflow-hidden rounded-xl border bg-card">
            <div className="h-10 border-b bg-muted-foreground/10" />
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="h-[60px] border-b last:border-b-0" />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-[92px] rounded-xl border bg-card p-4"
              >
                <div className="h-2 w-16 rounded-full bg-muted-foreground/15" />
                <div className="mt-4 h-6 w-24 rounded-md bg-muted-foreground/15" />
              </div>
            ))}
          </div>

          {variant === "cards" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[180px] rounded-xl border bg-card"
                />
              ))}
            </div>
          )}

          {variant === "charts" && (
            <>
              <div className="grid gap-4 lg:grid-cols-7">
                <div className="h-[320px] rounded-xl border bg-card lg:col-span-4" />
                <div className="h-[320px] rounded-xl border bg-card lg:col-span-3" />
              </div>
              <div className="h-[180px] rounded-xl border bg-card" />
            </>
          )}
        </>
      )}
    </div>
  );
}
