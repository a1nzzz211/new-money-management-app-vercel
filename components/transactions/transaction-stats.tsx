import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { netCashFlow } from "@/lib/analytics";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { TransactionTotals } from "@/lib/data";
import type { AppLocale } from "@/lib/types";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  WalletIcon,
} from "lucide-react";

export function TransactionStats({
  income,
  expense,
  savings,
  savingsIn,
  savingsOut,
  debtIn,
  debtOut,
  filtered = false,
  locale,
}: TransactionTotals & { filtered?: boolean; locale: AppLocale }) {
  const net = netCashFlow({ income, expense, savings, debtIn, debtOut });
  const t = getDictionary(locale);

  return (
    <div className="flex flex-col gap-2">
      {filtered && (
        <p className="text-xs text-muted-foreground">
          {t.filteredSummary}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.netCashFlow}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <WalletIcon className="size-3.5" />
            </div>
          </div>
          <p
            className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
              net >= 0 ? "text-foreground" : "text-negative "
            }`}
          >
            <Money value={net} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.typeIncome}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-positive/10 text-positive ">
              <ArrowDownLeftIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-positive  sm:text-lg">
            <Money value={income} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.typeExpense}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-negative/10 text-negative ">
              <ArrowUpRightIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-negative  sm:text-lg">
            <Money value={expense} />
          </p>
        </CardContent>
      </Card>

      <Card className="">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.savingsNet}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-info/10 text-info ">
              <PiggyBankIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-info  sm:text-lg">
            <Money value={savings} />
          </p>
          <p className="text-xs text-muted-foreground">
            <Money value={savingsIn} /> {t.depositShort} · <Money value={savingsOut} /> {t.withdrawShort}
          </p>
        </CardContent>
      </Card>

      <Card className="col-span-2 lg:col-span-1">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              {t.debtFlow}
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-warning/10 text-warning ">
              <HandCoinsIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-warning  sm:text-lg">
            <Money value={debtIn - debtOut} />
          </p>
          <p className="text-xs text-muted-foreground">
            <Money value={debtIn} /> {t.debtInShort} · <Money value={debtOut} /> {t.debtPayShort}
          </p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
