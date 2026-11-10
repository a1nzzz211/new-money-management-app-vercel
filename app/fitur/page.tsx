import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  GlobeIcon,
  HandCoinsIcon,
  PiggyBankIcon,
  TargetIcon,
} from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { RevealCss } from "@/components/motion/reveal-css";
import { PublicShell } from "@/components/public/public-shell";
import { DashboardPreview } from "@/components/public/dashboard-preview";
import { PublicCta } from "@/components/public/public-cta";
import { HudCorners } from "@/components/public/hud-corners";
import { getServerI18n } from "@/lib/i18n/server";
import { buildPreviewSections } from "@/lib/landing-preview";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.fiturBadge,
    description: t.fiturMetaDesc,
  };
}

export default async function FiturPage() {
  const { t, locale } = await getServerI18n();
  const previewSections = buildPreviewSections(t, locale);

  const features = [
    {
      title: t.fiturFeature1Title,
      description: t.fiturFeature1Desc,
      icon: ArrowLeftRightIcon,
      tone: "bg-positive/10 text-positive",
      span: "lg:col-span-4",
      image: "/features/transactions.png",
    },
    {
      title: t.fiturFeature2Title,
      description: t.fiturFeature2Desc,
      icon: TargetIcon,
      tone: "bg-info/10 text-info",
      span: "lg:col-span-2",
      image: "/features/budgets.png",
    },
    {
      title: t.fiturFeature3Title,
      description: t.fiturFeature3Desc,
      icon: PiggyBankIcon,
      tone: "bg-warning/10 text-warning",
      span: "lg:col-span-2",
      image: "/features/goals.png",
    },
    {
      title: t.fiturFeature4Title,
      description: t.fiturFeature4Desc,
      icon: HandCoinsIcon,
      tone: "bg-negative/10 text-negative",
      span: "lg:col-span-2",
      image: "/features/debts.png",
    },
    {
      title: t.fiturFeature5Title,
      description: t.fiturFeature5Desc,
      icon: BarChart3Icon,
      tone: "bg-brand/10 text-brand",
      span: "lg:col-span-2",
      image: "/features/reports.png",
    },
    {
      title: t.fiturFeature6Title,
      description: t.fiturFeature6Desc,
      icon: GlobeIcon,
      tone: "bg-muted text-muted-foreground",
      span: "lg:col-span-6",
      image: "/features/preferences.png",
    },
  ];

  const steps = [
    { title: t.fiturStep1Title, description: t.fiturStep1Desc },
    { title: t.fiturStep2Title, description: t.fiturStep2Desc },
    { title: t.fiturStep3Title, description: t.fiturStep3Desc },
  ];

  return (
    <PublicShell t={t}>
      <section className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-hud-grid opacity-70 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        />

        <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-6 py-12 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:py-16">
          <div>
            <RevealCss>
              <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                <CheckCircle2Icon className="size-3 text-brand" />
                {t.fiturBadge}
              </span>
            </RevealCss>

            <RevealCss delay={0.05}>
              <h1 className="mt-5 max-w-xl text-3xl font-semibold leading-[1.08] tracking-tight sm:text-4xl lg:text-5xl">
                {t.fiturTitle}
              </h1>
            </RevealCss>

            <RevealCss delay={0.1}>
              <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {t.fiturDesc}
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
                  href="/"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "px-5 transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100",
                  )}
                >
                  {t.fiturBackHome}
                </Link>
              </div>
            </RevealCss>

            <RevealCss delay={0.2}>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <CheckCircle2Icon className="size-3.5 text-brand" />
                {t.landingFree}
              </p>
            </RevealCss>
          </div>

          <RevealCss delay={0.15}>
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
              {t.fiturMotionTitle}
            </p>
            <DashboardPreview
              sections={previewSections}
              label={t.landingPreviewLabel}
            />
          </RevealCss>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 py-14 lg:py-20">
        <RevealCss>
          <div className="max-w-xl">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-brand">
              {t.landingFeaturesEyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.landingFeaturesTitle}
            </h2>
          </div>
        </RevealCss>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            const isWide = index === features.length - 1;
            return (
              <RevealCss
                key={feature.title}
                delay={index * 0.04}
                className={feature.span}
              >
                <article
                  className={cn(
                    "relative h-full overflow-hidden rounded-xl border bg-card",
                    isWide && "sm:flex sm:flex-row-reverse sm:items-stretch",
                  )}
                >
                  <HudCorners />
                  <div
                    className={cn(
                      "h-40 overflow-hidden bg-muted/30",
                      isWide
                        ? "border-b sm:h-[220px] sm:w-[180px] sm:shrink-0 sm:border-b-0 sm:border-l"
                        : "border-b",
                    )}
                  >
                    <Image
                      src={feature.image}
                      alt={feature.title}
                      width={1040}
                      height={430}
                      sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
                      className="h-full w-full object-cover object-left-top"
                    />
                  </div>

                  <div
                    className={cn(
                      "p-5",
                      isWide && "sm:flex sm:flex-1 sm:flex-col",
                    )}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-lg",
                          feature.tone,
                        )}
                      >
                        <Icon className="size-5" />
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground/60">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-4 font-semibold">{feature.title}</h3>
                    <p
                      className={cn(
                        "mt-1 text-xs leading-relaxed text-muted-foreground",
                        isWide && "sm:max-w-md",
                      )}
                    >
                      {feature.description}
                    </p>
                  </div>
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

      <section className="mx-auto w-full max-w-6xl px-6 py-12 lg:py-14">
        <RevealCss>
          <div className="relative flex flex-col gap-4 overflow-hidden rounded-xl border border-warning/30 bg-warning/5 p-5 sm:flex-row sm:items-start">
            <HudCorners className="opacity-40" />
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning/10 text-warning">
              <AlertTriangleIcon className="size-4" />
            </div>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold">{t.fiturDevTitle}</h2>
              <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
                {t.fiturDevDesc}
              </p>
            </div>
          </div>
        </RevealCss>
      </section>

      <PublicCta t={t} />
    </PublicShell>
  );
}
