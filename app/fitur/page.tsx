// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandLogo } from "@/components/layout/brand-logo";
import { SiteFooter } from "@/components/layout/site-footer";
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

export const metadata: Metadata = {
  title: "Fitur",
  description:
    "Ringkasan fitur Ainzz's Planner untuk mencatat transaksi, mengatur anggaran, memantau tabungan dan hutang/tagihan, serta mendapatkan laporan arus kas.",
};

const FEATURES = [
  {
    title: "Pencatatan Transaksi",
    description:
      "Catat pemasukan, pengeluaran, dan tabungan dengan kategori, catatan, serta tanggal. Gunakan filter bulan, jenis, kategori, atau pencarian untuk menemukan transaksi dengan cepat.",
    icon: ArrowLeftRightIcon,
    tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    title: "Anggaran & Alokasi",
    description:
      "Tentukan batas nominal atau persentase pemasukan per kategori. Total alokasi dijaga agar tidak melebihi pemasukan, dengan status Aman, Mendekati Batas, dan Melebihi Batas.",
    icon: TargetIcon,
    tone: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    title: "Target Tabungan",
    description:
      "Buat target dengan nominal dan tenggat waktu, catat setoran, lalu pantau progres, sisa target, dan estimasi sisihan per bulan.",
    icon: PiggyBankIcon,
    tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    title: "Hutang/Tagihan",
    description:
      "Catat kepada siapa Anda memiliki hutang atau tagihan, jumlah, dan jatuh temponya. Pembayaran otomatis masuk kategori Hutang/Tagihan dan progresnya terlacak.",
    icon: HandCoinsIcon,
    tone: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  {
    title: "Laporan & Analisis",
    description:
      "Dapatkan laporan tren 1/3/6/12 bulan, distribusi pengeluaran, pengeluaran terbesar, dan ketaatan anggaran. Telusuri histori lengkap dan ekspor ke CSV atau XLSX.",
    icon: BarChart3Icon,
    tone: "bg-brand/10 text-brand",
  },
  {
    title: "Preferensi & Multi-Currency",
    description:
      "Atur bahasa, tema, foto profil, dan tampilan nominal dalam IDR, MYR, USD, EUR, JPY, atau CNY. Perubahan tampilan tidak mengubah nilai data yang tersimpan.",
    icon: GlobeIcon,
    tone: "bg-muted text-muted-foreground",
  },
];

const STEPS = [
  {
    title: "Masuk dengan Google",
    description:
      "Gunakan akun Google untuk membuat sesi yang aman tanpa mengingat kata sandi tambahan.",
  },
  {
    title: "Catat dan atur",
    description:
      "Mulai dari transaksi harian, lalu tentukan anggaran dan target tabungan sesuai prioritas Anda.",
  },
  {
    title: "Evaluasi secara berkala",
    description:
      "Gunakan dashboard dan analisis untuk melihat pola, menyesuaikan rencana, dan menjaga arus kas tetap sehat.",
  },
];

export default function FiturPage() {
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
            Beranda
          </Link>
          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Masuk
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 py-16 lg:py-20">
        <section className="mx-auto flex w-full max-w-4xl flex-col items-center gap-5 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3.5 py-1 text-xs font-medium text-muted-foreground">
            <CheckCircle2Icon className="size-3.5 text-brand" />
            Fitur Ainzz&apos;s Planner
          </div>
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Kelola anggaran, pantau arus kas, dan baca laporannya
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Mulai dari pencatatan harian, alokasi anggaran, hingga laporan
            bulanan. Setiap fitur dirancang agar Anda bisa melihat kondisi
            keuangan dengan jelas dan mengambil langkah berikutnya tanpa
            menebak-nebak.
          </p>
          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full gap-2 px-7 sm:w-auto",
              )}
            >
              Mulai dengan Google
              <ArrowRightIcon className="size-4" />
            </Link>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full sm:w-auto",
              )}
            >
              Kembali ke beranda
            </Link>
          </div>
        </section>

        <section className="mx-auto mt-16 w-full max-w-5xl">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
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
              Cara Kerja
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight">
              Tiga langkah untuk mulai teratur
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, index) => (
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
                Aplikasi masih dalam pengembangan
              </h2>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Fitur dan data dapat berubah selama masa pengembangan. Gunakan
                aplikasi dengan hati-hati, jangan menyimpan informasi sensitif,
                dan tetap simpan catatan keuangan penting Anda di tempat lain.
                Syarat &amp; Ketentuan lengkap dapat dibaca saat masuk.
              </p>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
