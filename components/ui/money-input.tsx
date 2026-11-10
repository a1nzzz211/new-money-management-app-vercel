"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { useCurrency } from "@/components/providers/currency-provider";
import { CURRENCY_BY_CODE } from "@/lib/currency";
import { cn } from "@/lib/utils";

interface MoneyInputProps {
  id?: string;
  value: string; // raw numeric string, e.g. "1500000" or "1500.50"
  onValueChange: (value: string) => void;
  max?: number;
  disabled?: boolean;
  required?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
}

function localeTag(locale: "id" | "en"): string {
  return locale === "en" ? "en-US" : "id-ID";
}

/** Normalize arbitrary input into a raw numeric string (dot decimal). */
export function sanitizeMoneyInput(
  text: string,
  decimals: number,
  locale: "id" | "en",
): string {
  const decimalSeparator = locale === "id" ? "," : ".";
  const groupingSeparator = locale === "id" ? "." : ",";

  let cleaned = text.replace(/\s/g, "");

  if (decimals === 0) {
    return cleaned.replace(/[^\d]/g, "");
  }

  // Remove grouping separators first, then normalize the decimal separator.
  cleaned = cleaned.split(groupingSeparator).join("");
  cleaned = cleaned.split(decimalSeparator).join(".");
  cleaned = cleaned.replace(/[^\d.]/g, "");

  const firstDot = cleaned.indexOf(".");
  if (firstDot >= 0) {
    cleaned =
      cleaned.slice(0, firstDot + 1) +
      cleaned.slice(firstDot + 1).replace(/\./g, "");
  }

  const [intPart, decPart] = cleaned.split(".");
  const limitedDec = decPart !== undefined ? decPart.slice(0, decimals) : undefined;
  return limitedDec !== undefined ? `${intPart}.${limitedDec}` : intPart;
}

/** Format a raw numeric string for display (thousand separators). */
export function formatMoneyInput(
  raw: string,
  decimals: number,
  locale: "id" | "en",
): string {
  if (!raw) return "";

  const [intPart, decPart] = raw.split(".");
  const intNumber = Number(intPart || "0");
  const formattedInt = new Intl.NumberFormat(localeTag(locale), {
    maximumFractionDigits: 0,
  }).format(Number.isFinite(intNumber) ? intNumber : 0);

  if (decimals === 0) return formattedInt;

  const separator = locale === "id" ? "," : ".";
  return decPart !== undefined
    ? `${formattedInt}${separator}${decPart}`
    : formattedInt;
}

export function parseMoneyInput(raw: string): number {
  if (!raw) return 0;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Text input that formats thousands as the user types. The parent stores the
 * raw numeric string so server actions keep receiving plain numbers.
 */
export function MoneyInput({
  id,
  value,
  onValueChange,
  max,
  disabled,
  required,
  autoFocus,
  placeholder = "0",
  className,
  ...aria
}: MoneyInputProps) {
  const { currency, locale } = useCurrency();
  const decimals = CURRENCY_BY_CODE[currency].decimals;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const display = formatMoneyInput(value, decimals, locale);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const element = event.target;
    const caret = element.selectionStart ?? element.value.length;
    const digitsBeforeCaret = element.value
      .slice(0, caret)
      .replace(/[^\d]/g, "").length;

    let next = sanitizeMoneyInput(element.value, decimals, locale);

    if (max !== undefined && next) {
      const numeric = parseMoneyInput(next);
      if (numeric > max) {
        next = String(max);
      }
    }

    onValueChange(next);

    // Restore the caret after the same number of digits so editing in the
    // middle of a formatted number does not jump to the end.
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      let seen = 0;
      let position = 0;
      const text = input.value;
      while (position < text.length && seen < digitsBeforeCaret) {
        if (/\d/.test(text[position])) seen += 1;
        position += 1;
      }
      input.setSelectionRange(position, position);
    });
  };

  return (
    <div className={cn("group relative", className)} data-disabled={disabled || undefined}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-1 left-1 z-10 flex min-w-10 items-center justify-center rounded-md bg-muted/70 px-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-muted-foreground group-data-[disabled]:opacity-60"
      >
        {currency}
      </span>
      <Input
        ref={inputRef}
        id={id}
        type="text"
        inputMode={decimals > 0 ? "decimal" : "numeric"}
        value={display}
        onChange={handleChange}
        disabled={disabled}
        required={required}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={aria["aria-label"]}
        className="pl-[3.75rem] text-right tabular-nums"
      />
    </div>
  );
}
