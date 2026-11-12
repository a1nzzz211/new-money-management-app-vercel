"use client";

import * as React from "react";
import { revalidatePostedIncomes } from "@/lib/actions/incomes";

/**
 * Auto-posting happens during the server render, where Next.js cannot call
 * revalidatePath. When that render inserted rows, clear the client cache once
 * so other finance pages cached before the insert pick up the new income.
 */
export function AutoPostCacheInvalidator({ posted }: { posted: boolean }) {
  const sent = React.useRef(false);

  React.useEffect(() => {
    if (!posted || sent.current) return;
    sent.current = true;
    void revalidatePostedIncomes().catch(() => {});
  }, [posted]);

  return null;
}
