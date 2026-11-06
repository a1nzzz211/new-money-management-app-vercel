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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAccount } from "@/lib/actions/profile";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";
import { toastError } from "@/components/providers/localized-toast";
import { AlertTriangleIcon, Loader2Icon } from "lucide-react";

interface DeleteAccountDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  email: string;
  locale: AppLocale;
}

export function DeleteAccountDialog({
  open,
  onOpenChange,
  email,
  locale,
}: DeleteAccountDialogProps) {
  const t = getDictionary(locale);
  const [step, setStep] = React.useState<1 | 2>(1);
  const [confirmation, setConfirmation] = React.useState("");
  const [acknowledged, setAcknowledged] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const matches =
    confirmation.trim().toLowerCase() === email.trim().toLowerCase();
  const canDelete = matches && acknowledged && !isPending;

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setStep(1);
      setConfirmation("");
      setAcknowledged(false);
    }
    onOpenChange(next);
  };

  const handleDelete = () => {
    if (!canDelete) return;

    startTransition(async () => {
      const result = await deleteAccount({ confirmation });
      if (!result.ok) {
        toastError(result.error);
        return;
      }

      onOpenChange(false);
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        {step === 1 ? (
          <>
            <AlertDialogHeader>
              <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangleIcon className="size-5" />
              </div>
              <AlertDialogTitle>{t.deleteStepOneTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {t.deleteStepOneDesc}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
              >
                {t.cancel}
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => setStep(2)}
              >
                {t.deleteStepOneConfirm}
              </Button>
            </AlertDialogFooter>
          </>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleDelete();
            }}
            className="flex flex-col gap-4"
          >
            <AlertDialogHeader>
              <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangleIcon className="size-5" />
              </div>
              <AlertDialogTitle>{t.deleteStepTwoTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {t.deleteStepTwoDesc}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="delete-account-confirmation"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.deleteConfirmLabel}
              </Label>
              <Input
                id="delete-account-confirmation"
                type="text"
                autoComplete="off"
                placeholder={t.deleteConfirmPlaceholder}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                disabled={isPending}
                autoFocus
              />
              {confirmation.length > 0 && !matches ? (
                <p className="text-xs text-destructive">
                  {t.deleteConfirmMismatch}
                </p>
              ) : null}
            </div>

            <Label className="flex items-start gap-2 text-xs font-normal text-muted-foreground">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) => setAcknowledged(event.target.checked)}
                disabled={isPending}
                className="mt-0.5 size-4 shrink-0 rounded border-input accent-destructive"
              />
              <span>{t.deleteAcknowledge}</span>
            </Label>

            <AlertDialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isPending}
                onClick={() => handleOpenChange(false)}
              >
                {t.cancel}
              </Button>
              <Button type="submit" variant="destructive" disabled={!canDelete}>
                {isPending && (
                  <Loader2Icon className="mr-1.5 size-4 animate-spin" />
                )}
                {isPending ? t.deletePending : t.deleteFinalButton}
              </Button>
            </AlertDialogFooter>
          </form>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
