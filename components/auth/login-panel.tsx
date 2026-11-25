// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangleIcon,
  FileTextIcon,
  Loader2Icon,
  MailIcon,
} from "lucide-react";
import { cn } from "cn";
import { signInWithGoogle } from "@/lib/auth/actions";
import {
  isGoogleLoginEnabled,
  isPasswordLoginEnabled,
} from "@/lib/auth/password-login";
import { HudCorners } from "@/components/public/hud-corners";
import { Button, buttonVariants } from "@/components/ui/button";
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

function GoogleIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.3 0-6-2.75-6-6.15S8.7 5.9 12 5.9c1.9 0 3.15.8 3.87 1.5l2.64-2.55C16.9 3.3 14.7 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12S6.7 21.7 12 21.7c5.55 0 9.22-3.9 9.22-9.4 0-.63-.07-1.1-.16-1.6H12z"
      />
    </svg>
  );
}

function TermsDialog({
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

export function LoginPanel({
  deleted = false,
}: {
  deleted?: boolean;
}) {
  const { t } = useI18n();
  const [agreed, setAgreed] = React.useState(false);
  const [termsOpen, setTermsOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const googleEnabled = isGoogleLoginEnabled();
  const passwordEnabled = isPasswordLoginEnabled();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!agreed || isPending) return;

    startTransition(async () => {
      await signInWithGoogle();
    });
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border bg-card p-6 shadow-xl sm:p-7">
        <HudCorners />

        <div className="relative">
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
            Ainzz&apos;s Planner
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">
            {t.loginHeadline}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground lg:hidden">
            {t.loginTagline}
          </p>

          {deleted ? (
            <p className="mt-4 rounded-lg border border-positive/30 bg-positive/10 px-3 py-2 text-xs text-positive">
              {t.loginDeleted}
            </p>
          ) : null}

          {googleEnabled ? (
            <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3">
              <Button
                type="submit"
                className="w-full gap-2"
                size="lg"
                disabled={!agreed || isPending}
              >
                {isPending ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <GoogleIcon />
                )}
                {isPending ? t.loginRedirecting : t.loginContinue}
              </Button>

              <div className="flex items-start gap-2 text-left">
                <input
                  id="login-terms"
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => setAgreed(event.target.checked)}
                  disabled={isPending}
                  className="mt-0.5 size-4 shrink-0 rounded border-input accent-brand"
                />
                <div className="space-y-1">
                  <Label
                    htmlFor="login-terms"
                    className="text-xs font-normal leading-relaxed text-muted-foreground"
                  >
                    {t.loginAgree}
                  </Label>
                  <button
                    type="button"
                    onClick={() => setTermsOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand underline-offset-4 hover:underline"
                  >
                    <FileTextIcon className="size-3" />
                    {t.loginReadTerms}
                  </button>
                </div>
              </div>

              {!agreed ? (
                <p className="text-center text-xs text-muted-foreground">
                  {t.loginMustAgree}
                </p>
              ) : null}
            </form>
          ) : (
            <Link
              href="/login/email"
              className={cn(buttonVariants({ size: "lg" }), "mt-6 w-full gap-2")}
            >
              <MailIcon className="size-4" />
              {t.loginEmailTitle}
            </Link>
          )}

          {googleEnabled && passwordEnabled ? (
            <p className="mt-5 text-center">
              <Link
                href="/login/email"
                className="text-xs font-medium text-brand underline-offset-4 hover:underline"
              >
                {t.loginEmailTitle}
              </Link>
            </p>
          ) : null}
        </div>
      </div>

      <TermsDialog open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  );
}
