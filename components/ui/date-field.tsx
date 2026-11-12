"use client";

import * as React from "react";
import { format, isValid, parseISO } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import type { Matcher } from "react-day-picker";
import { CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useI18n } from "@/components/providers/i18n-provider";
import { hariIni } from "@/lib/format";
import { cn } from "@/lib/utils";

interface DateFieldProps {
  id?: string;
  value: string; // YYYY-MM-DD, or "" when empty
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  clearable?: boolean;
  clearLabel?: string;
  min?: string; // YYYY-MM-DD, inclusive
  max?: string; // YYYY-MM-DD, inclusive
  "aria-label"?: string;
  className?: string;
}

/**
 * Date input that follows the app locale instead of the browser's. Native
 * `input[type=date]` renders in the OS locale, so an Indonesian user saw
 * 11/10/2026. This shows `11-Nov-2026` in both languages (the month name is
 * localized) and always stores ISO.
 */
export function DateField({
  id,
  value,
  onChange,
  disabled,
  placeholder,
  clearable = false,
  clearLabel,
  min,
  max,
  className,
  ...aria
}: DateFieldProps) {
  const { locale } = useI18n();
  const [open, setOpen] = React.useState(false);
  const dateLocale = locale === "en" ? enUS : idLocale;

  const parsed = value ? parseISO(value) : null;
  const selected = parsed && isValid(parsed) ? parsed : undefined;
  const minDate = min ? parseISO(min) : null;
  const maxDate = max ? parseISO(max) : null;
  const disabledDays: Matcher[] = [];
  if (minDate && isValid(minDate)) disabledDays.push({ before: minDate });
  if (maxDate && isValid(maxDate)) disabledDays.push({ after: maxDate });
  // One rule for both locales: day, short month, year. A bare numeric month was
  // ambiguous, and switching order per locale made the same field read
  // differently in the two languages.
  const display = selected
    ? format(selected, "dd-MMM-yyyy", { locale: dateLocale })
    : null;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            id={id}
            type="button"
            disabled={disabled}
            aria-label={aria["aria-label"]}
            className={cn(
              "flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-sm transition-colors",
              "outline-none focus-visible:border-brand focus-visible:ring-3 focus-visible:ring-brand/20",
              "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50",
              "dark:bg-input/30",
              className,
            )}
          />
        }
      >
        <span className={cn("truncate", !display && "text-muted-foreground")}>
          {display ?? placeholder}
        </span>
        <CalendarIcon className="size-3.5 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected ?? parseISO(hariIni())}
          locale={dateLocale}
          disabled={disabledDays.length > 0 ? disabledDays : undefined}
          onSelect={(next) => {
            if (!next) return;
            onChange(format(next, "yyyy-MM-dd"));
            setOpen(false);
          }}
        />
        {clearable && value ? (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              {clearLabel}
            </Button>
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
