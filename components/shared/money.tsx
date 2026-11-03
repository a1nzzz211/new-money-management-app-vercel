"use client";

import { useCurrency } from "@/components/providers/currency-provider";

/** Render a stored IDR amount in the user's selected currency. */
export function Money({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const { format } = useCurrency();
  return <span className={className}>{format(value)}</span>;
}
