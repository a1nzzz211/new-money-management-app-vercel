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
    { value: ALL, label: t.allTypes },
    { value: "expense", label: t.typeExpense },
    { value: "income", label: t.typeIncome },
    { value: "savings", label: t.typeSavings },
    { value: "debt", label: t.typeDebt },
  ];

  const currentMonth = searchParams.get("month") || "";
  const currentType = searchParams.get("type") || "";
  const currentCategory = searchParams.get("categoryId") || "";
  const currentSearch = searchParams.get("search") || "";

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
      ...options.map((month) => ({ value: month, label: namaBulan(month, locale) })),
    ];
  }, [currentMonth, locale, t.allPeriods]);

  // Filter category dropdown based on currentType if selected.
  const availableCategories = React.useMemo(() => {
    if (!currentType || currentType === "debt") return categories;
    return categories.filter((c) => c.kind === currentType);
  }, [categories, currentType]);

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-3.5 shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <form
          key={currentSearch}
          onSubmit={handleSearchSubmit}
          className="relative min-w-[200px] flex-1 sm:max-w-xs"
        >
          <SearchIcon className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="search"
            type="text"
            placeholder={t.searchTransactions}
            defaultValue={currentSearch}
            className="pl-8 text-xs"
          />
        </form>

        <div className="min-w-[150px]">
          <Select
            items={monthOptions}
            value={bulanValid(currentMonth) ?? ALL}
            onValueChange={(next) =>
              updateFilters({
                month: next === ALL ? null : (next as string),
              })
            }
          >
            <SelectTrigger size="sm" className="w-full text-xs">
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
        </div>

        <div className="min-w-[140px]">
          <Select
            items={TYPE_OPTIONS}
            value={currentType || ALL}
            onValueChange={(next) => {
              const value = next === ALL ? null : (next as string);
              updateFilters({ type: value, categoryId: null });
            }}
          >
            <SelectTrigger size="sm" className="w-full text-xs">
              <SelectValue placeholder={t.allTypes} />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              {TYPE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-[160px]">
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
          />
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleClearFilters}
            className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <XIcon className="size-3.5" />
            {t.resetFilters}
          </Button>
        )}
      </div>
    </div>
  );
}
