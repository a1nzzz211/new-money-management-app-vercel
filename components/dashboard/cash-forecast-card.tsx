"use client";

import Link from "next/link";
import { CalendarClockIcon } from "lucide-react";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CashForecast } from "@/lib/cash-forecast";
import { tanggalPendek } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CashForecastCard({ forecast }: { forecast: CashForecast }) {
  const { format } = useCurrency();
  const { locale, t } = useI18n();
  const netSign =
    forecast.net > 0 ? "+" : forecast.net < 0 ? "\u2212" : "";

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle className="text-sm font-semibold">
            {t.cashForecastTitle}
          </CardTitle>
          <CardDescription className="text-xs">
            {t.cashForecastDesc}
          </CardDescription>
          <p className="mt-1 font-mono text-[10px] text-muted-foreground">
            {tanggalPendek(forecast.from, locale)} -{" "}
            {tanggalPendek(forecast.to, locale)}
          </p>
        </div>
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <CalendarClockIcon className="size-4" aria-hidden />
        </div>
      </CardHeader>

      <CardContent className="grid gap-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:gap-x-10">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.cashForecastNet}
            </p>
            <p
              className={cn(
                "mt-1 text-3xl font-semibold tracking-tight tabular-nums",
                forecast.net > 0 && "text-positive",
                forecast.net < 0 && "text-negative",
              )}
            >
              {netSign}
              {format(Math.abs(forecast.net))}
            </p>
            <p className="mt-2 text-[10px] text-muted-foreground">
              {t.cashForecastNote}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:shrink-0 sm:gap-8">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                {t.cashForecastIn}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-positive">
                {forecast.incoming > 0 ? "+" : ""}
                {format(forecast.incoming)}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                {t.cashForecastOut}
              </p>
              <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-negative">
                {forecast.outgoing > 0 ? "\u2212" : ""}
                {format(forecast.outgoing)}
              </p>
            </div>
          </div>
        </div>

        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {t.cashForecastNext}
          </p>

          {forecast.items.length > 0 ? (
            <ul className="mt-2 max-h-60 divide-y overflow-y-auto overscroll-contain">
              {forecast.items.map((item) => (
                <li
                  key={`${item.kind}-${item.id}-${item.date}`}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.label}</p>
                    <p className="mt-0.5 text-[10px] text-muted-foreground">
                      {tanggalPendek(item.date, locale)}
                      {item.overdue ? ` · ${t.cashForecastOverdue}` : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-mono text-sm font-semibold tabular-nums",
                      item.direction === "in" ? "text-positive" : "text-negative",
                    )}
                  >
                    {item.direction === "in" ? "+" : "\u2212"}
                    {format(item.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-2 rounded-lg border border-dashed p-4">
              <p className="text-sm text-muted-foreground">
                {t.cashForecastEmpty}
              </p>
              <Link
                href="/pemasukan"
                className="mt-2 inline-block text-xs font-medium text-brand hover:underline"
              >
                {t.cashForecastAdd}
              </Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
