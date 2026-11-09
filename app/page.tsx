// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { Reveal } from "@/components/motion/reveal";
import { RevealCss } from "@/components/motion/reveal-css";
import { REVEAL_STAGGER } from "@/components/motion/motion-tokens";
import { AppPreviewLazy } from "@/components/landing/app-preview-lazy";
import { buildPreviewSections } from "@/lib/landing-preview";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  PiggyBankIcon,
  TargetIcon,
} from "lucide-react";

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
      tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    },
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

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {t.signIn}
            </Link>
          </div>
        </header>

        <main className="flex flex-1 flex-col items-center px-6 py-16 text-center lg:py-24">
          <section className="mx-auto flex max-w-3xl flex-col items-center gap-6">
            <RevealCss>
              <BrandLogo
                className="size-20 rounded-2xl shadow-sm ring-1 ring-border"
                priority
              />
            </RevealCss>

            <RevealCss delay={0.05}>
              <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
                <CheckCircle2Icon className="size-3.5 text-brand" />
                {t.landingBadge}
              </div>
            </RevealCss>

            <RevealCss delay={0.1}>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                {t.landingTitle}
              </h1>
            </RevealCss>

            <RevealCss delay={0.15}>
              <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
                {t.landingDesc}
              </p>
            </RevealCss>

            <RevealCss delay={0.2}>
              <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
                <Link
                  href="/login"
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "w-full gap-2 px-8 transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 sm:w-auto",
                  )}
                >
                  {t.landingStart}
                </Link>
                <Link
                  href="/fitur"
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "w-full gap-2 transition-transform duration-150 ease-out hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 sm:w-auto",
                  )}
                >
                  {t.landingLearnMore}
                  <ArrowRightIcon className="size-4" />
                </Link>
              </div>
            </RevealCss>

            <RevealCss delay={0.25}>
              <p className="text-xs text-muted-foreground">{t.landingFree}</p>
            </RevealCss>
          </section>

          <section className="relative isolate mx-auto mt-12 w-full max-w-4xl text-left">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-6 -z-10 bg-hud-grid [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
            />
            <RevealCss delay={0.3}>
              <AppPreviewLazy
                sections={previewSections}
                label={t.landingPreviewLabel}
              />
            </RevealCss>
          </section>

          <section className="mx-auto mt-20 w-full max-w-5xl text-left">
            <Reveal>
              <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                    {t.landingFeaturesEyebrow}
                  </p>
                  <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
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
            </Reveal>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.title} delay={index * REVEAL_STAGGER}>
                    <Card className="relative h-full shadow-xs transition-transform duration-150 ease-out hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
                      <span
                        aria-hidden
                        className="absolute right-4 top-4 font-mono text-[10px] font-medium text-muted-foreground/60"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <CardContent className="flex flex-col gap-2 pt-6">
                        <div
                          className={cn(
                            "flex size-10 items-center justify-center rounded-lg",
                            item.tone,
                          )}
                        >
                          <Icon className="size-5" />
                        </div>
                        <h3 className="font-semibold text-foreground">
                          {item.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {item.description}
                        </p>
                      </CardContent>
                    </Card>
                  </Reveal>
                );
              })}
            </div>
          </section>
        </main>

        <SiteFooter />
    </div>
  );
}
