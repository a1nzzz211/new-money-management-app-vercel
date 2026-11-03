"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { updatePreferences } from "@/lib/actions/profile";
import {
  CURRENCIES,
  formatRate,
  type Rates,
} from "@/lib/currency";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { tanggal } from "@/lib/format";
import {
  APP_LOCALES,
  THEME_MODES,
  type AppLocale,
  type Currency,
  type ThemeMode,
} from "@/lib/types";

const SELECT_CLASS =
  "flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30";

export function PreferencesForm({
  locale,
  theme,
  currency,
  rates,
}: {
  locale: AppLocale;
  theme: ThemeMode;
  currency: Currency;
  rates: Rates;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const t = getDictionary(locale);
  const [localeValue, setLocaleValue] = React.useState<AppLocale>(locale);
  const [themeValue, setThemeValue] = React.useState<ThemeMode>(theme);
  const [currencyValue, setCurrencyValue] = React.useState<Currency>(currency);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    startTransition(async () => {
      const result = await updatePreferences({
        locale: localeValue,
        theme: themeValue,
        currency: currencyValue,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      setTheme(themeValue);
      toast.success(t.preferencesSaved);
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="preference-locale"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.language}
        </Label>
        <select
          id="preference-locale"
          value={localeValue}
          onChange={(event) =>
            setLocaleValue(event.target.value as AppLocale)
          }
          disabled={isPending}
          className={SELECT_CLASS}
        >
          {APP_LOCALES.map((value) => (
            <option key={value} value={value} className="dark:bg-slate-900">
              {value === "id" ? t.indonesian : t.english}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">{t.languageDesc}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="preference-theme"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.theme}
        </Label>
        <select
          id="preference-theme"
          value={themeValue}
          onChange={(event) => {
            const next = event.target.value as ThemeMode;
            setThemeValue(next);
            setTheme(next);
          }}
          disabled={isPending}
          className={SELECT_CLASS}
        >
          {THEME_MODES.map((value) => (
            <option key={value} value={value} className="dark:bg-slate-900">
              {value === "system"
                ? t.themeSystem
                : value === "light"
                  ? t.themeLight
                  : t.themeDark}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">{t.themeDesc}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="preference-currency"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.currency}
        </Label>
        <select
          id="preference-currency"
          value={currencyValue}
          onChange={(event) =>
            setCurrencyValue(event.target.value as Currency)
          }
          disabled={isPending}
          className={SELECT_CLASS}
        >
          {CURRENCIES.map((item) => (
            <option
              key={item.code}
              value={item.code}
              className="dark:bg-slate-900"
            >
              {localeValue === "en" ? item.labelEn : item.label} ({item.code})
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">{t.currencyDesc}</p>
        <p className="text-xs text-muted-foreground">
          {currencyValue !== "IDR"
            ? `${formatRate(currencyValue, rates, localeValue)} · `
            : ""}
          {rates.source === "fallback" ? t.rateFallback : t.rateInfo}{" "}
          {tanggal(rates.asOf)}
        </p>
      </div>

      <div>
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? (
            <Loader2Icon className="mr-1.5 size-4 animate-spin" />
          ) : null}
          {isPending ? t.saving : t.save}
        </Button>
      </div>
    </form>
  );
}
