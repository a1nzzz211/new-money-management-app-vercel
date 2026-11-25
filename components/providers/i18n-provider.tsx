"use client";

import * as React from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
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
  dictionary,
  syncDocument = true,
  children,
}: {
  locale: AppLocale;
  /** The active dictionary, built on the server. Sending only this locale
   * keeps the inactive dictionary out of the client bundle. */
  dictionary: Dictionary;
  /** Write `<html lang>` from this provider. The root layout leaves it to the
   * nested dashboard provider, which knows the saved profile locale. */
  syncDocument?: boolean;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    activeLocale = locale;
    if (syncDocument) document.documentElement.lang = locale;
  }, [locale, syncDocument]);
  const value = React.useMemo<I18nContextValue>(
    () => ({ locale, t: dictionary }),
    [locale, dictionary],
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
