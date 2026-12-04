"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { signInWithPasswordAction } from "@/lib/auth/actions";
import { TermsAgreement } from "@/components/auth/terms-consent";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordLoginForm() {
  const { t } = useI18n();
  const [agreed, setAgreed] = React.useState(false);
  const [error, setError] = React.useState<
    "disabled" | "invalid" | "rate_limited" | null
  >(null);
  const [isPending, startTransition] = React.useTransition();
  const agreeHintId = "password-terms-hint";

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!agreed || isPending) return;

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");

    setError(null);
    startTransition(async () => {
      const result = await signInWithPasswordAction({ email, password });
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
      <div className="grid gap-1.5">
        <Label htmlFor="email">{t.loginEmailLabel}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder={t.loginEmailPlaceholder}
          required
          autoFocus
        />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="password">{t.loginPasswordLabel}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>

      {error ? (
        <p role="alert" className="text-xs text-negative">
          {error === "disabled"
            ? t.loginEmailDisabled
            : error === "rate_limited"
              ? t.loginEmailRateLimited
              : t.loginEmailError}
        </p>
      ) : null}

      <div className="space-y-2">
        <TermsAgreement
          id="password-terms"
          checked={agreed}
          onChange={setAgreed}
          disabled={isPending}
          hintId={agreeHintId}
        />
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full gap-2"
        disabled={!agreed || isPending}
        aria-describedby={!agreed ? agreeHintId : undefined}
      >
        {isPending ? <Loader2Icon className="size-4 animate-spin" /> : null}
        {isPending ? t.loginEmailSubmitting : t.loginEmailSubmit}
      </Button>
    </form>
  );
}
