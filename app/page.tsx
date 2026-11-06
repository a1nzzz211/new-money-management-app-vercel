// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/layout/site-footer";
import { cn } from "@/lib/utils";
import {
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BarChart3Icon,
  CheckCircle2Icon,
  PiggyBankIcon,
  TargetIcon,
} from "lucide-react";

const HIGHLIGHTS = [
  {
    title: "Catat dengan rapi",
    description:
      "Pemasukan, pengeluaran, dan tabungan dalam satu catatan yang mudah dicari dan difilter.",
    icon: ArrowLeftRightIcon,
    tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Kelola anggaran",
    description:
      "Alokasikan anggaran per kategori tanpa melebihi pemasukan, lalu pantau sisa alokasinya.",
    icon: TargetIcon,
    tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    title: "Pantau progres",
    description:
      "Ikuti target tabungan, hutang/tagihan terdekat, dan arus kas dalam satu dashboard.",
    icon: PiggyBankIcon,
    tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    title: "Dapatkan laporan",
    description:
      "Lihat tren, kategori terbesar, ketaatan anggaran, dan ekspor laporan kapan saja.",
    icon: BarChart3Icon,
    tone: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
];

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  }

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
            Masuk
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 py-16 text-center lg:py-24">
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-6">
          <BrandLogo
            className="size-20 rounded-2xl shadow-sm ring-1 ring-border"
            priority
          />

          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
            <CheckCircle2Icon className="size-3.5 text-brand" />
            Pengelolaan Keuangan Cerdas &amp; Mandiri
          </div>

          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Kendalikan Arus Kas &amp; Wujudkan Target Finansial Anda
          </h1>

          <p className="max-w-2xl text-base text-muted-foreground sm:text-lg">
            Ainzz&apos;s Planner membantu Anda mencatat arus kas, mengatur anggaran
            tanpa melebihi pemasukan, memantau tabungan dan hutang/tagihan,
            serta menyajikan laporan visual dalam satu tempat.
          </p>

          <div className="flex flex-col items-center gap-3 pt-2 sm:flex-row">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full gap-2 px-8 sm:w-auto",
              )}
            >
              Mulai dengan Google
            </Link>
            <Link
              href="/fitur"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full gap-2 sm:w-auto",
              )}
            >
              Pelajari Lebih Lanjut
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>

          <p className="text-xs text-muted-foreground">
            Gratis, masuk dengan akun Google Anda.
          </p>
        </section>

        <section className="mx-auto mt-20 w-full max-w-5xl text-left">
          <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                Sekilas Fitur
              </p>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
                Kelola uang, bukan sekadar mencatat pengeluaran
              </h2>
            </div>
            <Link
              href="/fitur"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline"
            >
              Lihat semua fitur
              <ArrowRightIcon className="size-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="shadow-xs">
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
              );
            })}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
