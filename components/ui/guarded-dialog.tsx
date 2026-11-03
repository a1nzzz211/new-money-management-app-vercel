"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { useGlobalMutationPending } from "@/lib/hooks/use-submit-guard";

/**
 * Dialog that refuses to close while a guarded mutation is in flight, so a
 * closing animation cannot hide a save that is still running.
 */
export function GuardedDialog({
  open,
  onOpenChange,
  children,
  ...props
}: React.ComponentProps<typeof Dialog>) {
  const pending = useGlobalMutationPending();

  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && pending) return;
        onOpenChange?.(next, details);
      }}
      {...props}
    >
      {children}
    </Dialog>
  );
}
