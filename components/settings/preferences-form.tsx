"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { updatePreferences } from "@/lib/actions/profile";
import { getDictionary } from "@/lib/i18n/dictionaries";
import {
  APP_LOCALES,
  THEME_MODES,
  type AppLocale,
  type ThemeMode,
} from "@/lib/types";

const SELECT_CLASS =
  "flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30";

export function PreferencesForm({
  locale,
  theme,
}: {
  locale: AppLocale;
  theme: ThemeMode;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const t = getDictionary(locale);
  const [localeValue, setLocaleValue] = React.useState<AppLocale>(locale);
  const [themeValue, setThemeValue] = React.useState<ThemeMode>(theme);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    startTransition(async () => {
      const result = await updatePreferences({
        locale: localeValue,
        theme: themeValue,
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
        <Label className="text-xs font-medium text-muted-foreground">
          {t.currency}
        </Label>
        <div className="rounded-lg border border-dashed bg-muted/30 px-3 py-2 text-sm">
          {t.currencyValue}
        </div>
        <p className="text-xs text-muted-foreground">{t.currencyComingSoon}</p>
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
