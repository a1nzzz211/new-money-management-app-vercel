"use client";

import * as React from "react";
import { AlertTriangleIcon, FileTextIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/components/providers/i18n-provider";

export function TermsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-warning/10 text-warning">
            <AlertTriangleIcon className="size-5" />
          </div>
          <DialogTitle>{t.termsTitle}</DialogTitle>
          <DialogDescription>{t.termsDesc}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm text-muted-foreground">
          <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs leading-relaxed text-warning">
            {t.termsWarning}
          </p>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              {t.terms1Title}
            </h3>
            <p className="leading-relaxed">{t.terms1Body}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              {t.terms2Title}
            </h3>
            <p className="leading-relaxed">{t.terms2Body}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              {t.terms3Title}
            </h3>
            <p className="leading-relaxed">{t.terms3Body}</p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              {t.terms4Title}
            </h3>
            <p className="leading-relaxed">{t.terms4Body}</p>
          </section>

          <p className="text-xs text-muted-foreground">{t.termsUpdated}</p>
        </div>

        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {t.termsUnderstand}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TermsAgreement({
  id,
  checked,
  onChange,
  disabled = false,
  hintId,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  /** Renders the "check the agreement" hint with this id and links it to the trigger. */
  hintId?: string;
}) {
  const { t } = useI18n();
  const [termsOpen, setTermsOpen] = React.useState(false);
  const describedBy = hintId && !checked ? hintId : undefined;

  return (
    <>
      <div className="flex items-start gap-2 text-left">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          disabled={disabled}
          className="mt-0.5 size-4 shrink-0 rounded border-input accent-brand"
        />
        <div className="space-y-1">
          <Label
            htmlFor={id}
            className="text-xs font-normal leading-relaxed text-muted-foreground"
          >
            {t.loginAgree}
          </Label>
          <button
            type="button"
            onClick={() => setTermsOpen(true)}
            aria-haspopup="dialog"
            className="inline-flex items-center gap-1 text-xs font-medium text-brand underline-offset-4 hover:underline"
          >
            <FileTextIcon className="size-3" />
            {t.loginReadTerms}
          </button>
        </div>
      </div>

      {describedBy ? (
        <p
          id={hintId}
          role="status"
          className="text-center text-xs text-muted-foreground"
        >
          {t.loginMustAgree}
        </p>
      ) : null}

      <TermsDialog open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  );
}
