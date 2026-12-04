import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { PasswordLoginForm } from "@/components/auth/password-login-form";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { isGoogleLoginEnabled, isPasswordLoginEnabled } from "@/lib/auth/password-login";
import { getServerI18n } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.loginEmailTitle,
    robots: { index: false, follow: false },
  };
}

export default async function EmailLoginPage() {
  if (!isPasswordLoginEnabled()) {
    notFound();
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  const { t } = await getServerI18n();
  const googleEnabled = isGoogleLoginEnabled();

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <BrandLogo className="size-8" priority />
            <span className="text-sm font-bold tracking-tight">
              Ainzz&apos;s Planner
            </span>
          </Link>

          <h1 className="mt-8 text-2xl font-semibold tracking-tight">
            {t.loginEmailTitle}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.loginEmailDesc}
          </p>

          <PasswordLoginForm />

          <Link
            href={googleEnabled ? "/login" : "/"}
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeftIcon className="size-3.5" />
            {googleEnabled ? t.loginEmailBack : t.loginEmailBackHome}
          </Link>

          <p className="mt-8 text-[11px] text-muted-foreground">
            {googleEnabled ? t.loginEmailLocalNote : t.loginEmailModeNote}
          </p>
        </div>
      </main>
    </div>
  );
}
