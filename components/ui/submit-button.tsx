"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Loader2Icon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SubmitButtonProps extends React.ComponentProps<typeof Button> {
  pending?: boolean;
  pendingText?: string;
}

/** Primary action button that blocks repeat clicks while a mutation runs. */
export function SubmitButton({
  pending,
  pendingText,
  children,
  disabled,
  className,
  ...props
}: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={cn("gap-1.5", className)}
      {...props}
    >
      {pending ? <Loader2Icon className="size-4 animate-spin" /> : null}
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
