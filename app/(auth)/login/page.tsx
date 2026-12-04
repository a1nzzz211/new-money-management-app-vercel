// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon, CheckCircle2Icon } from "lucide-react";
import { LoginPanel } from "@/components/auth/login-panel";
import { BrandLogo } from "@/components/layout/brand-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { HudCorners } from "@/components/public/hud-corners";
import { getServerI18n } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: t.signIn };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string; error?: string }>;
}) {
  const params = await searchParams;
  const { t } = await getServerI18n();

  const benefits = [
    t.landingHighlightRecordTitle,
    t.landingHighlightBudgetTitle,
    t.landingHighlightProgressTitle,
  ];

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      <main className="grid flex-1 lg:grid-cols-[1.05fr_1fr]">
        <section className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between dark:bg-brand-soft dark:text-foreground">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          />
          <HudCorners />

          <div className="relative">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandLogo className="size-9" priority />
              <span className="text-sm font-bold tracking-tight">
                Ainzz&apos;s Planner
              </span>
            </Link>
          </div>

          <div className="relative max-w-md">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary-foreground/60 dark:text-muted-foreground">
              {t.publicEyebrow}
            </p>
            <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
              {t.landingTitle}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-primary-foreground/70 dark:text-muted-foreground">
              {t.loginTagline}
            </p>

            <ul className="mt-8 space-y-3">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5 text-sm">
                  <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-brand-bright dark:text-brand" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative font-mono text-[10px] uppercase tracking-[0.16em] text-primary-foreground/50 dark:text-muted-foreground">
            {t.landingFree}
          </p>
        </section>

        <section className="flex flex-col items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <Link
              href="/"
              className="mb-8 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground lg:hidden"
            >
              <ArrowLeftIcon className="size-3.5" />
              <BrandLogo className="size-6" priority />
              {t.fiturHome}
            </Link>

            <LoginPanel
              deleted={params.deleted === "1"}
              error={params.error ?? null}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
