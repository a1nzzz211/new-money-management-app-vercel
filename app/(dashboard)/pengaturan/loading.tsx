"use client";

import { useI18n } from "@/components/providers/i18n-provider";

export default function PengaturanLoading() {
  const { t } = useI18n();
  return (
    <div
      aria-label={t.loadingSettings}
      className="flex animate-pulse flex-col gap-6"
    >
      <div className="space-y-2">
        <div className="h-8 w-48 rounded-md bg-muted" />
        <div className="h-4 w-80 max-w-full rounded-md bg-muted" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, card) => (
          <div
            key={card}
            className="rounded-xl bg-card p-4 ring-1 ring-foreground/10"
          >
            <div className="h-5 w-32 rounded-md bg-muted" />
            <div className="mt-2 h-4 w-56 max-w-full rounded-md bg-muted" />
            <div className="mt-6 space-y-3">
              <div className="h-20 w-20 rounded-full bg-muted" />
              <div className="h-8 w-full rounded-md bg-muted" />
              <div className="h-8 w-full rounded-md bg-muted" />
              <div className="h-8 w-24 rounded-md bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
