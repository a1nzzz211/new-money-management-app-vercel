import { Card, CardContent } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { netCashFlow } from "@/lib/analytics";
import type { TransactionTotals } from "@/lib/data";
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
}: TransactionTotals & { filtered?: boolean }) {
  const net = netCashFlow({ income, expense, savings, debtIn, debtOut });

  return (
    <div className="flex flex-col gap-2">
      {filtered && (
        <p className="text-xs text-muted-foreground">
          Ringkasan mengikuti filter aktif, bukan total seluruh bulan.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Arus Kas Bersih
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <WalletIcon className="size-3.5" />
            </div>
          </div>
          <p
            className={`mt-1.5 text-base font-bold tabular-nums sm:text-lg ${
              net >= 0 ? "text-foreground" : "text-red-600 dark:text-red-400"
            }`}
          >
            <Money value={net} />
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pemasukan
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ArrowDownLeftIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-lg">
            <Money value={income} />
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Pengeluaran
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-red-500/10 text-red-600 dark:text-red-400">
              <ArrowUpRightIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-red-600 dark:text-red-400 sm:text-lg">
            <Money value={expense} />
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-xs">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Tabungan (Net)
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <PiggyBankIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-blue-600 dark:text-blue-400 sm:text-lg">
            <Money value={savings} />
          </p>
          <p className="text-[11px] text-muted-foreground">
            <Money value={savingsIn} /> setor · <Money value={savingsOut} /> tarik
          </p>
        </CardContent>
      </Card>

      <Card className="col-span-2 shadow-xs lg:col-span-1">
        <CardContent className="p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Arus Hutang/Tagihan
            </span>
            <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <HandCoinsIcon className="size-3.5" />
            </div>
          </div>
          <p className="mt-1.5 text-base font-bold tabular-nums text-amber-600 dark:text-amber-400 sm:text-lg">
            <Money value={debtIn - debtOut} />
          </p>
          <p className="text-[11px] text-muted-foreground">
            <Money value={debtIn} /> masuk · <Money value={debtOut} /> bayar
          </p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
