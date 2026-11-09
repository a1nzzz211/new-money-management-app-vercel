import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function PublicShell({
  t,
  children,
}: {
  t: Dictionary;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo className="size-8" priority />
            <span className="text-sm font-bold tracking-tight">
              Ainzz&apos;s Planner
            </span>
          </Link>

          <nav className="flex items-center gap-2">
            <Link
              href="/fitur"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              {t.publicFeatures}
            </Link>
            <ThemeToggle />
            <Link
              href="/login"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              {t.signIn}
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
