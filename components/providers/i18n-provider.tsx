"use client";

import * as React from "react";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";

interface I18nContextValue {
  locale: AppLocale;
  t: Dictionary;
}

const I18nContext = React.createContext<I18nContextValue | null>(null);

/**
 * Latest locale rendered by the provider. Server action errors are plain
 * strings, so the toast helper needs the active locale without a hook.
 */
let activeLocale: AppLocale = "id";

export function getActiveLocale(): AppLocale {
  return activeLocale;
}

export function I18nProvider({
  locale,
  children,
}: {
  locale: AppLocale;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    activeLocale = locale;
  }, [locale]);
  const value = React.useMemo<I18nContextValue>(
    () => ({ locale, t: getDictionary(locale) }),
    [locale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = React.useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used inside I18nProvider");
  }
  return context;
}
