"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";
import { Loader2Icon, LogOutIcon } from "lucide-react";

interface LogoutConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: AppLocale;
}

export function LogoutConfirmDialog({
  open,
  onOpenChange,
  locale,
}: LogoutConfirmDialogProps) {
  const t = getDictionary(locale);
  const [isPending, startTransition] = React.useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await signOut();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <LogOutIcon className="size-5" />
          </div>
          <AlertDialogTitle>{t.logoutConfirmTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.logoutConfirmDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleLogout}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t.logoutConfirmButton}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
