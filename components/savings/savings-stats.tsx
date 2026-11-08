import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale, SavingsAccountBalance } from "@/lib/types";
import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  LandmarkIcon,
  PiggyBankIcon,
} from "lucide-react";

interface SavingsStatsProps {
  accounts: SavingsAccountBalance[];
  monthIn: number;
  monthOut: number;
  locale: AppLocale;
}

export function SavingsStats({
  accounts,
  monthIn,
  monthOut,
  locale,
}: SavingsStatsProps) {
  const t = getDictionary(locale);
  const total = accounts.reduce(
    (sum, account) => sum + Number(account.balance),
    0,
  );

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.totalBalance}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-info/10 text-info ">
              <PiggyBankIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-info  sm:text-lg">
            <Money value={total} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.activeAccounts}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <LandmarkIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-foreground sm:text-lg">
            {accounts.length}
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.depositsThisMonth}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-positive/10 text-positive ">
              <ArrowDownToLineIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-positive  sm:text-lg">
            <Money value={monthIn} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.withdrawalsThisMonth}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-warning/10 text-warning ">
              <ArrowUpFromLineIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-warning  sm:text-lg">
            <Money value={monthOut} />
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
