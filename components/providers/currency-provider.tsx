"use client";

import * as React from "react";
import {
  formatMoney,
  formatMoneyShort,
  fromBase,
  toBase,
  type Rates,
} from "@/lib/currency";
import type { AppLocale, Currency } from "@/lib/types";

interface CurrencyContextValue {
  currency: Currency;
  locale: AppLocale;
  rates: Rates;
  format: (amountIdr: number) => string;
  formatShort: (amountIdr: number) => string;
  formatIdr: (amountIdr: number) => string;
  toBase: (amount: number) => number;
  fromBase: (amountIdr: number) => number;
}

const CurrencyContext = React.createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({
  currency,
  locale,
  rates,
  children,
}: {
  currency: Currency;
  locale: AppLocale;
  rates: Rates;
  children: React.ReactNode;
}) {
  const value = React.useMemo<CurrencyContextValue>(
    () => ({
      currency,
      locale,
      rates,
      format: (amountIdr) => formatMoney(amountIdr, { currency, locale, rates }),
      formatShort: (amountIdr) =>
        formatMoneyShort(amountIdr, { currency, locale, rates }),
      formatIdr: (amountIdr) =>
        formatMoney(amountIdr, { currency: "IDR", locale, rates }),
      toBase: (amount) => toBase(amount, currency, rates),
      fromBase: (amountIdr) => fromBase(amountIdr, currency, rates),
    }),
    [currency, locale, rates],
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const context = React.useContext(CurrencyContext);
  if (!context) {
    throw new Error("useCurrency must be used inside CurrencyProvider");
  }
  return context;
}
