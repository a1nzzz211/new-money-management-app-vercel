// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  PiggyBankIcon,
  TargetIcon,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { RevealCss } from "@/components/motion/reveal-css";
import { PublicShell } from "@/components/public/public-shell";
import { DashboardPreview } from "@/components/public/dashboard-preview";
import { PublicCta } from "@/components/public/public-cta";
import { HudCorners } from "@/components/public/hud-corners";
import { buildPreviewSections } from "@/lib/landing-preview";
import { cn } from "@/lib/utils";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

  const { t, locale } = await getServerI18n();
  const previewSections = buildPreviewSections(t, locale);

  const highlights = [
    {
      title: t.landingHighlightRecordTitle,
      description: t.landingHighlightRecordDesc,
      icon: ArrowLeftRightIcon,
      tone: "bg-positive/10 text-positive",
    },
    {
      title: t.landingHighlightBudgetTitle,
      description: t.landingHighlightBudgetDesc,
      icon: TargetIcon,
      tone: "bg-info/10 text-info",
    },
    {
      title: t.landingHighlightProgressTitle,
      description: t.landingHighlightProgressDesc,
      icon: PiggyBankIcon,
      tone: "bg-warning/10 text-warning",
    },
    {
      title: t.landingHighlightReportsTitle,
      description: t.landingHighlightReportsDesc,
      icon: BarChart3Icon,
      tone: "bg-brand/10 text-brand",
    },
  ];

  const steps = [
    { title: t.fiturStep1Title, description: t.fiturStep1Desc },
    { title: t.fiturStep2Title, description: t.fiturStep2Desc },
    { title: t.fiturStep3Title, description: t.fiturStep3Desc },
  ];

  const stats = [
    { label: t.publicStatCurrencyLabel, value: t.publicStatCurrency },
    { label: t.publicStatRangeLabel, value: t.publicStatRange },
    { label: t.publicStatExportLabel, value: t.publicStatExport },
  ];

  return (
    <PublicShell t={t}>
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-hud-grid opacity-70 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        />

        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-6 pb-14 pt-12 lg:grid-cols-[1.02fr_1.08fr] lg:items-center lg:gap-12 lg:pb-20 lg:pt-16">
          <div>
            <RevealCss>
              <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                <span className="size-1.5 rounded-full bg-brand-bright" />
                {t.publicEyebrow}
              </span>
            </RevealCss>

            <RevealCss delay={0.05}>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem]">
                {t.landingTitle}
              </h1>
            </RevealCss>

            <RevealCss delay={0.1}>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {t.landingDesc}
              </p>
            </RevealCss>

            <RevealCss delay={0.15}>
              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "gap-2 px-5 transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100",
                  )}
                >
                  {t.landingStart}
                  <ArrowRightIcon className="size-4" />
                </Link>
                <Link
                  href="/fitur"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "px-5 transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100",
                  )}
                >
                  {t.landingLearnMore}
                </Link>
              </div>
            </RevealCss>

            <RevealCss delay={0.2}>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2Icon className="size-3.5 text-brand" />
                {t.landingFree}
              </p>
            </RevealCss>

            <RevealCss delay={0.25}>
              <dl className="mt-8 grid max-w-md grid-cols-3 divide-x divide-border overflow-hidden rounded-xl border bg-card/70">
                {stats.map((stat) => (
                  <div key={stat.label} className="p-3">
                    <dt className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                      {stat.label}
                    </dt>
                    <dd className="mt-1 text-xs font-semibold">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </RevealCss>
          </div>

          <RevealCss delay={0.18}>
            <DashboardPreview
              sections={previewSections}
              label={t.landingPreviewLabel}
            />
          </RevealCss>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-16 lg:pb-20">
        <RevealCss>
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
                {t.landingFeaturesEyebrow}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t.landingFeaturesTitle}
              </h2>
            </div>
            <Link
              href="/fitur"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
            >
              {t.landingViewAllFeatures}
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>
        </RevealCss>

        <div className="grid gap-4 sm:grid-cols-2">
          {highlights.map((item, index) => {
            const Icon = item.icon;
            return (
              <RevealCss key={item.title} delay={index * 0.05}>
                <article className="relative h-full overflow-hidden rounded-xl border bg-card p-5">
                  <HudCorners />
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={cn(
                        "flex size-10 items-center justify-center rounded-lg",
                        item.tone,
                      )}
                    >
                      <Icon className="size-5" />
                    </div>
                    <span className="font-mono text-[10px] text-muted-foreground/60">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </article>
              </RevealCss>
            );
          })}
        </div>
      </section>

      <section className="border-y bg-muted/30">
        <div className="mx-auto w-full max-w-6xl px-6 py-14 lg:py-16">
          <RevealCss>
            <div className="max-w-xl">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
                {t.fiturHow}
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                {t.fiturHowTitle}
              </h2>
            </div>
          </RevealCss>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <RevealCss key={step.title} delay={index * 0.05}>
                <div className="h-full rounded-xl border bg-card p-5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] font-semibold text-brand">
                      0{index + 1}
                    </span>
                    <span className="h-px flex-1 bg-border" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </RevealCss>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-14 lg:pt-16">
        <PublicCta t={t} />
      </div>
    </PublicShell>
  );
}
