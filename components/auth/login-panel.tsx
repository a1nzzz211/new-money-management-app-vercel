// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2Icon, MailIcon } from "lucide-react";
import { cn } from "cn";
import { signInWithGoogle } from "@/lib/auth/actions";
import {
  isGoogleLoginEnabled,
  isPasswordLoginEnabled,
} from "@/lib/auth/password-login";
import { TermsAgreement } from "@/components/auth/terms-consent";
import { HudCorners } from "@/components/public/hud-corners";
import { Button, buttonVariants } from "@/components/ui/button";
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

export function LoginPanel({
  deleted = false,
  error = null,
}: {
  deleted?: boolean;
  error?: string | null;
}) {
  const { t } = useI18n();
  const [agreed, setAgreed] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const googleEnabled = isGoogleLoginEnabled();
  const passwordEnabled = isPasswordLoginEnabled();
  const agreeHintId = "login-terms-hint";
  const errorMessage =
    error === "google"
      ? t.loginErrorGoogle
      : error === "auth"
        ? t.loginErrorAuth
        : null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!agreed || isPending) return;

    startTransition(async () => {
      await signInWithGoogle();
    });
  };

  return (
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

        {errorMessage ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-negative/30 bg-negative/10 px-3 py-2 text-xs text-negative"
          >
            {errorMessage}
          </p>
        ) : null}

        {deleted ? (
          <p className="mt-4 rounded-lg border border-positive/30 bg-positive/10 px-3 py-2 text-xs text-positive">
            {t.loginDeleted}
          </p>
        ) : null}

        {googleEnabled ? (
          <form onSubmit={handleSubmit} className="mt-6">
            <Button
              type="submit"
              className="w-full gap-2"
              size="lg"
              disabled={!agreed || isPending}
              aria-describedby={!agreed ? agreeHintId : undefined}
            >
              {isPending ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <GoogleIcon />
              )}
              {isPending ? t.loginRedirecting : t.loginContinue}
            </Button>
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

        <div className="mt-3">
          <TermsAgreement
            id="login-terms"
            checked={agreed}
            onChange={setAgreed}
            disabled={googleEnabled && isPending}
            hintId={googleEnabled ? agreeHintId : undefined}
          />
        </div>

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
  );
}
