import Link from "next/link";
import { ArrowRightIcon, CheckCircle2Icon } from "lucide-react";
import { RevealCss } from "@/components/motion/reveal-css";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function PublicCta({ t }: { t: Dictionary }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 pb-20">
      <RevealCss>
        <div className="relative overflow-hidden rounded-2xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 dark:bg-brand-soft dark:text-foreground">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-hud-grid opacity-20 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          />
          <span aria-hidden className="pointer-events-none absolute inset-0">
            <span className="absolute left-2 top-2 size-2 border-l border-t border-brand-bright/40" />
            <span className="absolute right-2 top-2 size-2 border-r border-t border-brand-bright/40" />
            <span className="absolute bottom-2 left-2 size-2 border-b border-l border-brand-bright/40" />
            <span className="absolute bottom-2 right-2 size-2 border-b border-r border-brand-bright/40" />
          </span>

          <div className="relative mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-primary-foreground/70 dark:border-brand/20 dark:bg-brand/10 dark:text-muted-foreground">
              <CheckCircle2Icon className="size-3 text-brand-bright dark:text-brand" />
              {t.landingFree}
            </span>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t.publicCtaTitle}
            </h2>
            <p className="max-w-lg text-sm text-primary-foreground/70 dark:text-muted-foreground">
              {t.publicCtaDesc}
            </p>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "gap-2 bg-primary-foreground px-7 text-primary hover:bg-primary-foreground/90 dark:bg-foreground dark:text-background dark:hover:bg-foreground/90",
                )}
              >
                {t.landingStart}
                <ArrowRightIcon className="size-4" />
              </Link>
              <Link
                href="/fitur"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "border-primary-foreground/20 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground dark:border-brand/25 dark:text-foreground",
                )}
              >
                {t.landingLearnMore}
              </Link>
            </div>
          </div>
        </div>
      </RevealCss>
    </section>
  );
}
