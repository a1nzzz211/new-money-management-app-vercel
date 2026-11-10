"use client";

import * as React from "react";
import { addMonths, format, parseISO } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useI18n } from "@/components/providers/i18n-provider";
import { bulanIni, namaBulan } from "@/lib/format";

interface MonthFieldProps {
  id?: string;
  value: string; // YYYY-MM
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

/**
 * Month picker that uses the app locale. Native `input[type=month]` follows the
 * browser locale, so Indonesian pages showed "November 2026" instead of
 * "November 2026" in the app's own month formatting.
 */
export function MonthField({
  id,
  value,
  onChange,
  disabled,
  placeholder,
  className,
}: MonthFieldProps) {
  const { locale } = useI18n();
  const current = bulanIni();

  const options = React.useMemo(() => {
    const months: string[] = [];
    const anchor = parseISO(`${current}-01`);
    for (let offset = -18; offset <= 6; offset += 1) {
      months.push(format(addMonths(anchor, offset), "yyyy-MM"));
    }
    if (value && !months.includes(value)) months.push(value);
    return months.map((month) => ({
      value: month,
      label: namaBulan(month, locale),
    }));
  }, [current, locale, value]);

  return (
    <Select
      items={options}
      value={value}
      onValueChange={(next) => onChange(String(next))}
      disabled={disabled}
    >
      <SelectTrigger id={id} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} side="bottom">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
