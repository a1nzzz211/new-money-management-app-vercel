import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import type { DebtTotals } from "@/lib/analytics";
import {
  AlertTriangleIcon,
  CalendarClockIcon,
  HandCoinsIcon,
  UsersIcon,
} from "lucide-react";

interface DebtStatsProps {
  totals: DebtTotals;
}

export function DebtStats({ totals }: DebtStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Hutang/Tagihan Aktif
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <HandCoinsIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            <Money value={totals.activeAmount} />
          </p>
          <p className="text-[11px] text-muted-foreground">
            {totals.activeCount} hutang/tagihan belum lunas
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Jatuh Tempo 7 Hari
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <CalendarClockIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {totals.dueSoonCount} hutang/tagihan
          </p>
          <p className="text-[11px] text-muted-foreground">
            Segera dibayar
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Terlambat
            </span>
            <div
              className={`flex size-7 items-center justify-center rounded-md ${
                totals.overdueCount > 0
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              <AlertTriangleIcon className="size-3.5" />
            </div>
          </div>
          <p
            className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
              totals.overdueCount > 0
                ? "text-red-600 dark:text-red-400"
                : "text-foreground"
            }`}
          >
            {totals.overdueCount} hutang/tagihan
          </p>
          <p className="text-[11px] text-muted-foreground">
            Melewati jatuh tempo
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pemberi Hutang/Tagihan
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-muted text-muted-foreground">
              <UsersIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {totals.counterpartyCount} orang
          </p>
          <p className="text-[11px] text-muted-foreground">
            Dengan hutang/tagihan aktif
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
