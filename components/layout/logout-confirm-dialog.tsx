"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { useI18n } from "@/components/providers/i18n-provider";
import { Loader2Icon, LogOutIcon, ShieldCheckIcon } from "lucide-react";

interface LogoutConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  email: string | null;
  initials: string;
}

export function LogoutConfirmDialog({
  open,
  onOpenChange,
  name,
  email,
  initials,
}: LogoutConfirmDialogProps) {
  const { t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await signOut();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-[calc(100%-2rem)]! gap-0! overflow-hidden p-0! before:hidden sm:max-w-sm!">
        <div className="border-b border-destructive/10 bg-destructive/5 px-5 pt-5 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive ring-1 ring-destructive/15">
              <LogOutIcon className="size-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-medium tracking-[0.16em] text-destructive/80 uppercase">
                {t.logoutConfirmEyebrow}
              </p>
              <AlertDialogTitle className="mt-1 text-lg leading-tight">
                {t.logoutConfirmTitle}
              </AlertDialogTitle>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-5 py-4">
          <AlertDialogDescription className="text-xs leading-relaxed">
            {t.logoutConfirmDesc}
          </AlertDialogDescription>

          <div className="flex items-center gap-2.5 rounded-lg border bg-muted/30 px-3 py-2">
            <Avatar size="sm">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-foreground">
                {name}
              </p>
              {email ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {email}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheckIcon className="mt-px size-3.5 shrink-0 text-positive" />
            <p>{t.logoutConfirmKeepData}</p>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t bg-muted/20 p-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            disabled={isPending}
            autoFocus
            onClick={() => onOpenChange(false)}
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="w-full sm:w-auto dark:text-background!"
            disabled={isPending}
            onClick={handleLogout}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t.logoutConfirmButton}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
