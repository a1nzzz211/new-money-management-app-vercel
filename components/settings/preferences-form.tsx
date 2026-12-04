"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updatePreferences, updateTheme } from "@/lib/actions/profile";
import {
  CURRENCIES,
  formatRate,
  type Rates,
} from "@/lib/currency";
import { useI18n } from "@/components/providers/i18n-provider";
import { applyTheme } from "@/lib/theme-transition";
import { tanggal } from "@/lib/format";
import {
  APP_LOCALES,
  THEME_MODES,
  type AppLocale,
  type Currency,
  type ThemeMode,
} from "@/lib/types";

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
  const { t } = useI18n();
  const [localeValue, setLocaleValue] = React.useState<AppLocale>(locale);
  const [themeValue, setThemeValue] = React.useState<ThemeMode>(theme);
  const [currencyValue, setCurrencyValue] = React.useState<Currency>(currency);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    startTransition(async () => {
      const result = await updatePreferences({
        locale: localeValue,
        currency: currencyValue,
      });

      if (!result.ok) {
        toastError(result.error);
        return;
      }

      toast.success(t.preferencesSaved);
      router.refresh();
    });
  };

  const handleThemeChange = (next: ThemeMode) => {
    setThemeValue(next);
    applyTheme(next, setTheme);

    startTransition(async () => {
      const result = await updateTheme(next);
      if (!result.ok) {
        toastError(result.error);
        return;
      }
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
        <Select
          items={APP_LOCALES.map((value) => ({
            value,
            label: value === "id" ? t.indonesian : t.english,
          }))}
          value={localeValue}
          onValueChange={(next) => setLocaleValue((next as AppLocale) ?? "id")}
          disabled={isPending}
        >
          <SelectTrigger id="preference-locale" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} side="bottom">
            {APP_LOCALES.map((value) => (
              <SelectItem key={value} value={value}>
                {value === "id" ? t.indonesian : t.english}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{t.languageDesc}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="preference-theme"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.theme}
        </Label>
        <Select
          items={THEME_MODES.map((value) => ({
            value,
            label:
              value === "system"
                ? t.themeSystem
                : value === "light"
                  ? t.themeLight
                  : t.themeDark,
          }))}
          value={themeValue}
          onValueChange={(next) => {
            handleThemeChange((next as ThemeMode) ?? "system");
          }}
          disabled={isPending}
        >
          <SelectTrigger id="preference-theme" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} side="bottom">
            {THEME_MODES.map((value) => (
              <SelectItem key={value} value={value}>
                {value === "system"
                  ? t.themeSystem
                  : value === "light"
                    ? t.themeLight
                    : t.themeDark}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{t.themeDesc}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="preference-currency"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.currency}
        </Label>
        <Select
          items={CURRENCIES.map((item) => ({
            value: item.code,
            label: `${localeValue === "en" ? item.labelEn : item.label} (${item.code})`,
          }))}
          value={currencyValue}
          onValueChange={(next) =>
            setCurrencyValue((next as Currency) ?? "IDR")
          }
          disabled={isPending}
        >
          <SelectTrigger id="preference-currency" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} side="bottom">
            {CURRENCIES.map((item) => (
              <SelectItem key={item.code} value={item.code}>
                {localeValue === "en" ? item.labelEn : item.label} ({item.code})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">{t.currencyDesc}</p>
        <p className="text-xs text-muted-foreground">
          {currencyValue !== "IDR"
            ? `${formatRate(currencyValue, rates, localeValue)} · `
            : ""}
          {rates.source === "fallback" ? t.rateFallback : t.rateInfo}{" "}
          {tanggal(rates.asOf, localeValue)}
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
