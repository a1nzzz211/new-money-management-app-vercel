"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { IncomeDialog } from "@/components/incomes/income-dialog";
import { DeleteIncomeDialog } from "@/components/incomes/delete-income-dialog";
import { postMonthlyIncome } from "@/lib/actions/incomes";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Category, MonthlyIncome } from "@/lib/types";
import { bulanIni, hariIni, namaBulan } from "@/lib/format";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import {
  BanknoteIcon,
  CalendarClockIcon,
  Loader2Icon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  RepeatIcon,
  Trash2Icon,
} from "lucide-react";

interface IncomeListProps {
  incomes: MonthlyIncome[];
  categories: Category[];
  postedRecurringIds: string[];
}

export function IncomeList({
  incomes,
  categories,
  postedRecurringIds,
}: IncomeListProps) {
  const { locale, t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingIncome, setEditingIncome] =
    React.useState<MonthlyIncome | null>(null);
  const [deletingIncome, setDeletingIncome] =
    React.useState<MonthlyIncome | null>(null);
  const [isPosting, startPosting] = React.useTransition();
  const todayDay = Number(hariIni().slice(8, 10));
  const monthStart = `${bulanIni()}-01`;

  const openAdd = () => {
    setEditingIncome(null);
    setDialogOpen(true);
  };

  const handlePost = () => {
    startPosting(async () => {
      const res = await postMonthlyIncome();
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      if (res.created === 0) {
        toast.info(t.noIncomeToPost);
        return;
      }

      toast.success(
        `${res.created} ${t.postedCountBefore}`,
      );
    });
  };

  return (
    <>
      <div className="flex flex-col gap-4">
        {incomes.length === 0 ? (
          <div className="flex min-h-[300px] w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card/50 p-8 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <BanknoteIcon className="size-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                {t.noIncomeSchedules}
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {t.noIncomeDesc}
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5" data-tour="pemasukan-add">
              <PlusIcon className="size-4" />
              {t.addIncome}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {incomes.length}
                </span>{" "}
                {t.incomeScheduleCount}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  onClick={handlePost}
                  size="sm"
                  variant="outline"
                  disabled={isPosting}
                  className="gap-1.5"
                  data-tour="pemasukan-post"
                >
                  {isPosting ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <PlayIcon className="size-4" />
                  )}
                  {t.postThisMonth}
                </Button>
                <Button onClick={openAdd} size="sm" className="gap-1.5" data-tour="pemasukan-add">
                  <PlusIcon className="size-4" />
                  {t.add}
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {incomes.map((income) => {
                const category = categories.find(
                  (item) => item.id === income.category_id,
                );
                const isPosted = postedRecurringIds.includes(income.id);
                const isFuture = income.day_of_month > todayDay;
                const appliesThisMonth =
                  income.start_month <= monthStart &&
                  (!income.end_month || income.end_month >= monthStart);
                return (
                  <Card key={income.id} className="relative overflow-hidden">
                    <span
                      aria-hidden
                      className="absolute inset-x-0 top-0 h-0.5 bg-positive"
                    />
                    <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {income.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className={
                              income.is_active
                                ? "border-transparent bg-positive/10 text-xs font-medium text-positive "
                                : "text-xs"
                            }
                          >
                            {income.is_active ? t.active : t.paused}
                          </Badge>
                          {income.auto_post && (
                            <Badge variant="secondary" className="gap-1 text-xs">
                              <RepeatIcon className="size-3" />
                              {t.automatic}
                            </Badge>
                          )}
                          {income.is_active && (
                            <Badge
                              variant="secondary"
                              className={
                                !appliesThisMonth
                                  ? "border-transparent bg-muted text-xs font-medium text-muted-foreground"
                                  : isPosted
                                    ? "border-transparent bg-positive/10 text-xs font-medium text-positive "
                                    : "border-transparent bg-warning/10 text-xs font-medium text-warning "
                              }
                            >
                              {!appliesThisMonth
                                ? t.notApplicable
                                : isPosted
                                  ? t.posted
                                  : isFuture
                                    ? `${t.waitingDay} ${income.day_of_month}`
                                    : t.notPosted}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => {
                            setEditingIncome(income);
                            setDialogOpen(true);
                          }}
                          title={t.editIncome}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <PencilIcon className="size-3.5" />
                          <span className="sr-only">{t.editIncome}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setDeletingIncome(income)}
                          title={t.deleteIncome}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2Icon className="size-3.5" />
                          <span className="sr-only">{t.deleteIncome}</span>
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      <p className="text-xl font-bold tabular-nums text-positive ">
                        <Money value={Number(income.amount)} />
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {category && (
                          <span className="flex items-center gap-1.5">
                            <span
                              className="size-2 rounded-full"
                              style={{ backgroundColor: category.color }}
                            />
                            {category.name}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <CalendarClockIcon className="size-3.5" />
                          {t.dayLabel} {income.day_of_month}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {namaBulan(income.start_month.slice(0, 7), locale)}
                        {income.end_month
                          ? ` – ${namaBulan(income.end_month.slice(0, 7), locale)}`
                          : ` – ${t.ongoing}`}
                      </p>
                      {income.notes && (
                        <p className="rounded-md bg-muted/40 px-2 py-1.5 text-xs text-muted-foreground">
                          {income.notes}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>

      <IncomeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        categories={categories}
        initialData={editingIncome}
      />

      <DeleteIncomeDialog
        open={Boolean(deletingIncome)}
        onOpenChange={(open) => {
          if (!open) setDeletingIncome(null);
        }}
        income={deletingIncome}
      />
    </>
  );
}
