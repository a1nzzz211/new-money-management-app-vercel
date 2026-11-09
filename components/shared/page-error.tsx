"use client";

import { AlertTriangleIcon } from "lucide-react";
import { HudCorners } from "@/components/public/hud-corners";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";

/** Lab-style route failure surface. */
export function PageError({
  pageLabel,
  onRetry,
}: {
  pageLabel: string;
  onRetry: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="relative flex min-h-[400px] flex-col items-center justify-center gap-4 overflow-hidden rounded-xl border border-negative/30 bg-negative/5 p-8 text-center">
      <HudCorners className="opacity-40" />
      <div className="flex size-12 items-center justify-center rounded-xl bg-negative/10 text-negative">
        <AlertTriangleIcon className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-negative">
          {t.errorLoadTitle}
        </p>
        <p className="text-base font-semibold text-foreground">{pageLabel}</p>
        <p className="mx-auto max-w-sm text-xs text-muted-foreground">
          {t.errorLoadDesc}
        </p>
      </div>
      <Button type="button" size="sm" onClick={onRetry} className="mt-1">
        {t.retry}
      </Button>
    </div>
  );
}
