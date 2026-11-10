"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CategorySelect } from "@/components/shared/category-select";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Category } from "@/lib/types";
import { rentangBulan, namaBulan, bulanIni, bulanValid } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SearchIcon, XIcon } from "lucide-react";

interface TransactionFiltersProps {
  categories: Category[];
}

const ALL = "__all__";

export function TransactionFilters({ categories }: TransactionFiltersProps) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const TYPE_OPTIONS = [
    { value: ALL, label: t.allTypes, dot: "bg-muted-foreground" },
    { value: "expense", label: t.typeExpense, dot: "bg-negative" },
    { value: "income", label: t.typeIncome, dot: "bg-positive" },
    { value: "savings", label: t.typeSavings, dot: "bg-info" },
    { value: "debt", label: t.typeDebt, dot: "bg-warning" },
  ];

  const currentMonth = searchParams.get("month") || "";
  const currentType = searchParams.get("type") || "";
  const currentCategory = searchParams.get("categoryId") || "";
  const currentSearch = searchParams.get("search") || "";
  const currentFrom = searchParams.get("from") || "";
  const currentTo = searchParams.get("to") || "";
  const currentSort = searchParams.get("sort") || "date";
  const currentDir = searchParams.get("dir") || "desc";
  const isRange = Boolean(
    currentFrom || currentTo || searchParams.get("mode") === "range",
  );

  const SORT_OPTIONS = [
    { value: "date:desc", label: t.sortDateDesc },
    { value: "date:asc", label: t.sortDateAsc },
    { value: "amount:desc", label: t.sortAmountDesc },
    { value: "amount:asc", label: t.sortAmountAsc },
  ];

  const updateFilters = React.useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString());

      // Reset page to 1 on filter change
      params.delete("page");

      for (const [key, value] of Object.entries(updates)) {
        if (!value) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      }

      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams],
  );

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const search = formData.get("search")?.toString().trim();
    updateFilters({ search: search || null });
  };

  const handleClearFilters = () => {
    router.push(pathname);
  };

  const hasActiveFilters = Boolean(
    currentMonth || currentType || currentCategory || currentSearch,
  );

  const handleModeChange = (range: boolean) => {
    updateFilters(
      range
        ? { mode: "range", month: null }
        : { mode: null, from: null, to: null, sort: null, dir: null },
    );
  };

  // Month options for the past 12 months, plus the active filter when it is
  // older than the rolling window so the control never renders blank.
  const monthOptions = React.useMemo(() => {
    const options = rentangBulan(bulanIni(), 12).reverse();
    const selected = bulanValid(currentMonth);
    if (selected && !options.includes(selected)) {
      options.unshift(selected);
    }
    return [
      { value: ALL, label: t.allPeriods },
      ...options.map((month) => ({
        value: month,
        label: namaBulan(month, locale),
      })),
    ];
  }, [currentMonth, locale, t.allPeriods]);

  // Filter category dropdown based on currentType if selected.
  const availableCategories = React.useMemo(() => {
    if (!currentType || currentType === "debt") return categories;
    return categories.filter((c) => c.kind === currentType);
  }, [categories, currentType]);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-0.5 text-xs font-medium">
          <button
            type="button"
            aria-pressed={!isRange}
            onClick={() => handleModeChange(false)}
            className={cn(
              "rounded-md px-2.5 py-1.5 transition-colors",
              !isRange
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.monthMode}
          </button>
          <button
            type="button"
            aria-pressed={isRange}
            onClick={() => handleModeChange(true)}
            className={cn(
              "rounded-md px-2.5 py-1.5 transition-colors",
              isRange
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.rangeMode}
          </button>
        </div>

        {isRange ? (
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {t.sortBy}
            </span>
            <Select
              items={SORT_OPTIONS}
              value={`${currentSort}:${currentDir}`}
              onValueChange={(value) => {
                const [nextSort, nextDir] = String(value).split(":");
                updateFilters({ sort: nextSort, dir: nextDir });
              }}
            >
              <SelectTrigger className="h-8 w-[180px] text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} side="bottom">
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <form
          key={currentSearch}
          onSubmit={handleSearchSubmit}
          className="relative min-w-0 flex-1"
        >
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="search"
            type="text"
            placeholder={t.searchTransactions}
            defaultValue={currentSearch}
            className="pl-8 pr-8"
          />
          {currentSearch ? (
            <button
              type="button"
              onClick={() => updateFilters({ search: null })}
              aria-label={t.resetFilters}
              className="absolute right-2 top-1/2 flex size-5 -translate-y-1/2 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : null}
        </form>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          {isRange ? (
            <>
              <Input
                type="date"
                aria-label={t.historyFrom}
                value={currentFrom}
                onChange={(event) =>
                  updateFilters({ from: event.target.value || null })
                }
                className="w-full sm:w-[150px]"
              />
              <Input
                type="date"
                aria-label={t.historyTo}
                value={currentTo}
                onChange={(event) =>
                  updateFilters({ to: event.target.value || null })
                }
                className="w-full sm:w-[150px]"
              />
            </>
          ) : (
            <Select
              items={monthOptions}
              value={bulanValid(currentMonth) ?? ALL}
              onValueChange={(next) =>
                updateFilters({
                  month: next === ALL ? null : (next as string),
                })
              }
            >
              <SelectTrigger className="w-full sm:w-[170px]">
                <SelectValue placeholder={t.allPeriods} />
              </SelectTrigger>
              <SelectContent alignItemWithTrigger={false} side="bottom">
                {monthOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <CategorySelect
            categories={availableCategories}
            value={currentCategory}
            onValueChange={(value) =>
              updateFilters({ categoryId: value || null })
            }
            allowAll
            allLabel={t.allCategories}
            placeholder={t.allCategories}
            manageHref={null}
            className="w-full sm:w-[180px]"
          />
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="h-8 gap-1 self-start text-xs text-muted-foreground hover:text-foreground lg:self-auto"
          >
            <XIcon className="size-3.5" />
            {t.resetFilters}
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto border-t pt-3">
        <span className="shrink-0 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {t.typeColumn}
        </span>
        <div className="flex shrink-0 items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5">
          {TYPE_OPTIONS.map((option) => {
            const active = (currentType || ALL) === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  updateFilters({
                    type: option.value === ALL ? null : option.value,
                    categoryId: null,
                  })
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className={cn("size-1.5 rounded-full", option.dot)} />
                {option.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
