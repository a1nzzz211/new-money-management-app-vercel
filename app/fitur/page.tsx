import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { getServerI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  GlobeIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  TargetIcon,
} from "lucide-react";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.fiturBadge,
    description: t.fiturMetaDesc,
  };
}

export default async function FiturPage() {
  const { t } = await getServerI18n();

  const features = [
    {
      title: t.fiturFeature1Title,
      description: t.fiturFeature1Desc,
      icon: ArrowLeftRightIcon,
      tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    },
    {
      title: t.fiturFeature2Title,
      description: t.fiturFeature2Desc,
      icon: TargetIcon,
      tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    },
    {
      title: t.fiturFeature3Title,
      description: t.fiturFeature3Desc,
      icon: PiggyBankIcon,
      tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    },
    {
      title: t.fiturFeature4Title,
      description: t.fiturFeature4Desc,
      icon: HandCoinsIcon,
      tone: "bg-red-500/10 text-red-600 dark:text-red-400",
    },
    {
      title: t.fiturFeature5Title,
      description: t.fiturFeature5Desc,
      icon: BarChart3Icon,
      tone: "bg-brand/10 text-brand",
    },
    {
      title: t.fiturFeature6Title,
      description: t.fiturFeature6Desc,
      icon: GlobeIcon,
      tone: "bg-muted text-muted-foreground",
    },
  ];

  const steps = [
    { title: t.fiturStep1Title, description: t.fiturStep1Desc },
    { title: t.fiturStep2Title, description: t.fiturStep2Desc },
    { title: t.fiturStep3Title, description: t.fiturStep3Desc },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b bg-card/50 px-6 backdrop-blur lg:px-12">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandLogo className="size-9" priority />
          <span className="text-base font-bold tracking-tight">
            Ainzz&apos;s Planner
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            <ArrowLeftIcon className="size-3.5" />
            {t.fiturHome}
          </Link>
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            {t.signIn}
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 py-16 lg:py-20">
        <section className="mx-auto flex w-full max-w-4xl flex-col items-center gap-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
            <CheckCircle2Icon className="size-3.5 text-brand" />
            {t.fiturBadge}
          </div>
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            {t.fiturTitle}
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            {t.fiturDesc}
          </p>
          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full gap-2 px-7 sm:w-auto",
              )}
            >
              {t.landingStart}
              <ArrowRightIcon className="size-4" />
            </Link>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full sm:w-auto",
              )}
            >
              {t.fiturBackHome}
            </Link>
          </div>
        </section>

        <section className="mx-auto mt-16 w-full max-w-5xl">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title} className="shadow-xs">
                  <CardContent className="flex flex-col gap-2 pt-6">
                    <div
                      className={cn(
                        "flex size-10 items-center justify-center rounded-lg",
                        feature.tone,
                      )}
                    >
                      <Icon className="size-5" />
                    </div>
                    <h2 className="font-semibold text-foreground">
                      {feature.title}
                    </h2>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        <section className="mx-auto mt-16 w-full max-w-5xl">
          <div className="mb-6 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand">
              {t.fiturHow}
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">
              {t.fiturHowTitle}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="rounded-xl border bg-card p-5 shadow-xs"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-brand/10 text-sm font-bold text-brand">
                  {index + 1}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-12 w-full max-w-4xl">
          <div className="flex flex-col gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 sm:flex-row sm:items-start">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <AlertTriangleIcon className="size-4" />
            </div>
            <div className="space-y-1 text-left">
              <h2 className="text-sm font-semibold text-foreground">
                {t.fiturDevTitle}
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t.fiturDevDesc}
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
