"use client";

import { toast } from "sonner";
import { localizeActionError } from "@/lib/i18n/action-errors";
import { getActiveLocale } from "@/components/providers/i18n-provider";

/** Show a server-action or validation error in the active locale. */
export function toastError(message: string, fallback?: string): void {
  const text = message || fallback || "";
  toast.error(localizeActionError(text, getActiveLocale()));
}
