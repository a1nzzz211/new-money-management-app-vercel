"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Money } from "@/components/shared/money";
import { IncomeDialog } from "@/components/incomes/income-dialog";
import { DeleteIncomeDialog } from "@/components/incomes/delete-income-dialog";
import { postMonthlyIncome } from "@/lib/actions/incomes";
import type { Category, MonthlyIncome } from "@/lib/types";
import { namaBulan } from "@/lib/format";
import { toast } from "sonner";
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
}

export function IncomeList({ incomes, categories }: IncomeListProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingIncome, setEditingIncome] =
    React.useState<MonthlyIncome | null>(null);
  const [deletingIncome, setDeletingIncome] =
    React.useState<MonthlyIncome | null>(null);
  const [isPosting, startPosting] = React.useTransition();

  const openAdd = () => {
    setEditingIncome(null);
    setDialogOpen(true);
  };

  const handlePost = () => {
    startPosting(async () => {
      const res = await postMonthlyIncome();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Pemasukan bulan ini berhasil diposting");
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
                Belum ada pemasukan bulanan
              </p>
              <p className="max-w-sm text-xs text-muted-foreground">
                Tambahkan gaji atau pemasukan rutin agar otomatis tercatat dan
                bisa dipakai sebagai dasar anggaran persentase.
              </p>
            </div>
            <Button onClick={openAdd} size="sm" className="mt-2 gap-1.5">
              <PlusIcon className="size-4" />
              Tambah Pemasukan
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {incomes.length}
                </span>{" "}
                jadwal pemasukan
              </p>
              <div className="flex items-center gap-2">
                <Button
                  onClick={handlePost}
                  size="sm"
                  variant="outline"
                  disabled={isPosting}
                  className="gap-1.5"
                >
                  {isPosting ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <PlayIcon className="size-4" />
                  )}
                  Posting Bulan Ini
                </Button>
                <Button onClick={openAdd} size="sm" className="gap-1.5">
                  <PlusIcon className="size-4" />
                  Tambah
                </Button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {incomes.map((income) => {
                const category = categories.find(
                  (item) => item.id === income.category_id,
                );
                return (
                  <Card key={income.id} className="shadow-xs">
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
                                ? "border-transparent bg-emerald-500/10 text-[10px] font-medium text-emerald-600 dark:text-emerald-400"
                                : "text-[10px]"
                            }
                          >
                            {income.is_active ? "Aktif" : "Dijeda"}
                          </Badge>
                          {income.auto_post && (
                            <Badge variant="secondary" className="gap-1 text-[10px]">
                              <RepeatIcon className="size-3" />
                              Otomatis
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
                          title="Edit Pemasukan"
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <PencilIcon className="size-3.5" />
                          <span className="sr-only">Edit</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setDeletingIncome(income)}
                          title="Hapus Pemasukan"
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2Icon className="size-3.5" />
                          <span className="sr-only">Hapus</span>
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                      <p className="text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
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
                          Tanggal {income.day_of_month}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {namaBulan(income.start_month.slice(0, 7))}
                        {income.end_month
                          ? ` – ${namaBulan(income.end_month.slice(0, 7))}`
                          : " – seterusnya"}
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
