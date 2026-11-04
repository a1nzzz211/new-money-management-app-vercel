"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dismissGettingStarted } from "@/lib/actions/profile";
import { toast } from "sonner";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleIcon,
  XIcon,
} from "lucide-react";

interface GettingStartedCardProps {
  hasIncome: boolean;
  hasAccount: boolean;
  hasGoal: boolean;
  hasBudget: boolean;
  hasTransaction: boolean;
}

const ITEMS = [
  {
    key: "income" as const,
    label: "Atur pemasukan bulanan",
    href: "/pemasukan",
  },
  {
    key: "account" as const,
    label: "Buat rekening tabungan",
    href: "/tabungan",
  },
  { key: "goal" as const, label: "Tentukan Target", href: "/goals" },
  { key: "budget" as const, label: "Atur anggaran", href: "/anggaran" },
  {
    key: "transaction" as const,
    label: "Catat transaksi pertama",
    href: "/transaksi",
  },
];

export function GettingStartedCard({
  hasIncome,
  hasAccount,
  hasGoal,
  hasBudget,
  hasTransaction,
}: GettingStartedCardProps) {
  const [isPending, startTransition] = React.useTransition();
  const [dismissed, setDismissed] = React.useState(false);

  const state = {
    income: hasIncome,
    account: hasAccount,
    goal: hasGoal,
    budget: hasBudget,
    transaction: hasTransaction,
  };

  const completed = ITEMS.filter((item) => state[item.key]).length;
  if (dismissed || completed === ITEMS.length) return null;

  const dismiss = () => {
    setDismissed(true);
    startTransition(async () => {
      const res = await dismissGettingStarted();
      if (!res.ok) toast.error(res.error);
    });
  };

  return (
    <Card className="shadow-xs">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div>
          <CardTitle className="text-sm font-semibold">
            Mulai dari sini
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {completed} dari {ITEMS.length} langkah selesai
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={dismiss}
          disabled={isPending}
          title="Sembunyikan checklist"
          className="text-muted-foreground hover:text-foreground"
        >
          <XIcon className="size-3.5" />
          <span className="sr-only">Sembunyikan</span>
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {ITEMS.map((item) => {
          const done = state[item.key];
          return (
            <Link
              key={item.key}
              href={item.href}
              className="flex items-center justify-between gap-2 rounded-md px-1.5 py-1 text-xs transition-colors hover:bg-muted/50"
            >
              <span className="flex items-center gap-2">
                {done ? (
                  <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <CircleIcon className="size-4 text-muted-foreground" />
                )}
                <span
                  className={
                    done
                      ? "text-muted-foreground line-through"
                      : "font-medium text-foreground"
                  }
                >
                  {item.label}
                </span>
              </span>
              {!done && (
                <ArrowRightIcon className="size-3.5 text-muted-foreground" />
              )}
            </Link>
          );
        })}
        <p className="pt-1 text-[11px] text-muted-foreground">
          Panduan lengkap bisa dibuka lagi dari menu profil → Panduan atau ikon
          buku di kanan atas.
        </p>
      </CardContent>
    </Card>
  );
}
