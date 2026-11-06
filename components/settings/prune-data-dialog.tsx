"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import {
  AlertTriangleIcon,
  Loader2Icon,
  RefreshCwIcon,
} from "lucide-react";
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
import {
  createPruneChallenge,
  pruneFinancialData,
} from "@/lib/actions/data";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";

interface PruneDataDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locale: AppLocale;
}

export function PruneDataDialog({
  open,
  onOpenChange,
  locale,
}: PruneDataDialogProps) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2>(1);
  const [challenge, setChallenge] = React.useState<string | null>(null);
  const [confirmation, setConfirmation] = React.useState("");
  const [isChallengePending, startChallenge] = React.useTransition();
  const [isPending, startPrune] = React.useTransition();

  const typed = confirmation.replace(/\s+/g, "").toUpperCase();
  const matches = challenge !== null && typed === challenge;
  const canDelete = matches && !isPending && !isChallengePending;

  function reset() {
    setStep(1);
    setChallenge(null);
    setConfirmation("");
  }

  function handleOpenChange(next: boolean) {
    if (!next && (isPending || isChallengePending)) return;
    if (!next) reset();
    onOpenChange(next);
  }

  function requestChallenge() {
    startChallenge(async () => {
      const result = await createPruneChallenge();
      if (!result.ok) {
        toastError(result.error);
        return;
      }

      setChallenge(result.code);
      setConfirmation("");
      setStep(2);
    });
  }

  function handleDelete() {
    if (!canDelete) return;

    startPrune(async () => {
      const result = await pruneFinancialData({ challenge: confirmation });
      if (!result.ok) {
        toastError(result.error);
        if (result.error.toLowerCase().includes("kedaluwarsa")) {
          setChallenge(null);
        }
        return;
      }

      toast.success(t.pruneSuccess);
      reset();
      onOpenChange(false);
      router.refresh();
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        {step === 1 ? (
          <>
            <AlertDialogHeader>
              <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <AlertTriangleIcon className="size-5" />
              </div>
              <AlertDialogTitle>{t.pruneStepOneTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {t.pruneStepOneDesc}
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
                disabled={isChallengePending}
                onClick={requestChallenge}
              >
                {isChallengePending && (
                  <Loader2Icon className="mr-1.5 size-4 animate-spin" />
                )}
                {t.pruneStepOneConfirm}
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
              <AlertDialogTitle>{t.pruneStepTwoTitle}</AlertDialogTitle>
              <AlertDialogDescription>
                {t.pruneStepTwoDesc}
              </AlertDialogDescription>
            </AlertDialogHeader>

            {challenge ? (
              <div
                aria-live="polite"
                className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-center"
              >
                <p className="text-xs text-muted-foreground">
                  {t.pruneCodeLabel}
                </p>
                <p className="mt-1 font-mono text-2xl font-bold tracking-[0.35em] text-destructive">
                  {challenge}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {t.pruneCodeExpiry}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed bg-muted/40 p-4 text-center text-xs text-muted-foreground">
                <p>{t.pruneCodeExpiry}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  disabled={isChallengePending}
                  onClick={requestChallenge}
                >
                  {isChallengePending ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <RefreshCwIcon className="size-4" />
                  )}
                  {t.pruneNewCode}
                </Button>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="prune-data-challenge"
                className="text-xs font-medium text-muted-foreground"
              >
                {t.pruneCodeLabel}
              </Label>
              <Input
                id="prune-data-challenge"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={12}
                placeholder={t.pruneCodePlaceholder}
                value={confirmation}
                onChange={(event) =>
                  setConfirmation(event.target.value.toUpperCase())
                }
                disabled={isPending || !challenge}
                autoFocus
              />
              {confirmation.length > 0 && !matches ? (
                <p className="text-xs text-destructive">
                  {t.pruneCodeMismatch}
                </p>
              ) : null}
            </div>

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
                {isPending ? t.prunePending : t.pruneFinalButton}
              </Button>
            </AlertDialogFooter>
          </form>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
