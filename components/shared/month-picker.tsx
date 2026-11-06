"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { addMonths, parseISO, format } from "date-fns";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { bulanIni, namaBulan, rentangBulan } from "@/lib/format";
import { useI18n } from "@/components/providers/i18n-provider";
import { cn } from "@/lib/utils";

interface MonthPickerProps {
  className?: string;
}

const MONTH_PATTERN = /^\d{4}-\d{2}$/;

export function MonthPicker({ className }: MonthPickerProps) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentMonth = bulanIni();
  const monthParam = searchParams.get("month") ?? "";
  const selectedMonth = MONTH_PATTERN.test(monthParam)
    ? monthParam
    : currentMonth;

  const options = React.useMemo(() => {
    const months = rentangBulan(currentMonth, 12).reverse();
    if (!months.includes(selectedMonth)) months.unshift(selectedMonth);
    return months;
  }, [currentMonth, selectedMonth]);

  const setMonth = React.useCallback(
    (month: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("page");
      if (month === currentMonth) {
        params.delete("month");
      } else {
        params.set("month", month);
      }
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    },
    [currentMonth, pathname, router, searchParams],
  );

  const shiftMonth = (offset: number) => {
    const next = format(
      addMonths(parseISO(`${selectedMonth}-01`), offset),
      "yyyy-MM",
    );
    setMonth(next);
  };

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={t.previousMonth}
        onClick={() => shiftMonth(-1)}
      >
        <ChevronLeftIcon />
      </Button>

      <Select
        items={options.map((month) => ({
          value: month,
          label: namaBulan(month, locale),
        }))}
        value={selectedMonth}
        onValueChange={(next) => setMonth((next as string) ?? selectedMonth)}
      >
        <SelectTrigger size="default" className="min-w-[150px]" aria-label={t.chooseMonth}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} side="bottom">
          {options.map((month) => (
            <SelectItem key={month} value={month}>
              {namaBulan(month, locale)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        aria-label={t.nextMonth}
        onClick={() => shiftMonth(1)}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  );
}
