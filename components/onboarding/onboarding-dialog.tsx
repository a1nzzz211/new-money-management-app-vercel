"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { completeOnboarding } from "@/lib/actions/profile";
import {
  BanknoteIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HandCoinsIcon,
  LandmarkIcon,
  SparklesIcon,
  TargetIcon,
  ArrowLeftRightIcon,
} from "lucide-react";
import { toast } from "sonner";

interface OnboardingDialogProps {
  initialOpen: boolean;
}

const STEPS = [
  {
    title: "Selamat datang di Money Tracker",
    description:
      "Kelola pemasukan, pengeluaran, tabungan, Target, dan hutang/tagihan dalam satu tempat. Panduan singkat ini menunjukkan urutan yang disarankan.",
    href: null,
    cta: null,
    icon: SparklesIcon,
  },
  {
    title: "1. Atur pemasukan bulanan",
    description:
      "Masukkan gaji atau pemasukan rutin. Sistem akan menambahkannya otomatis setiap bulan dan memakainya sebagai dasar anggaran persentase.",
    href: "/pemasukan",
    cta: "Buka Pemasukan",
    icon: BanknoteIcon,
  },
  {
    title: "2. Buat rekening tabungan",
    description:
      "Catat rekening bank, deposito, atau investasi. Setiap rekening punya kategori sendiri sehingga transaksi tabungan tetap sinkron.",
    href: "/tabungan",
    cta: "Buka Tabungan",
    icon: LandmarkIcon,
  },
  {
    title: "3. Tentukan Target",
    description:
      "Target adalah rencana. Target tidak dihitung sebagai pengeluaran sampai Anda benar-benar menyetor dana ke rekening tabungan.",
    href: "/goals",
    cta: "Buka Target",
    icon: TargetIcon,
  },
  {
    title: "4. Atur anggaran",
    description:
      "Pilih batas nominal atau persentase dari pemasukan. Mode Fleksibel memberi peringatan; mode Ketat menolak transaksi yang melebihi batas.",
    href: "/anggaran",
    cta: "Buka Anggaran",
    icon: TargetIcon,
  },
  {
    title: "5. Catat transaksi & hutang/tagihan",
    description:
      "Gunakan tab Transaksi untuk pengeluaran, pemasukan, tabungan, atau hutang/tagihan. Pembayaran hutang/tagihan bisa dicicil dan progresnya terlacak.",
    href: "/transaksi",
    cta: "Buka Transaksi",
    icon: ArrowLeftRightIcon,
  },
  {
    title: "6. Pantau lewat Dashboard",
    description:
      "Dashboard merangkum arus kas, saldo tabungan, status anggaran, Target, dan hutang/tagihan terdekat. Anda bisa membuka panduan ini lagi dari menu profil.",
    href: "/dashboard",
    cta: "Ke Dashboard",
    icon: HandCoinsIcon,
  },
];

export function OnboardingDialog({ initialOpen }: OnboardingDialogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const forcedOpen = searchParams.get("panduan") === "1";
  const open = initialOpen || forcedOpen;
  const [step, setStep] = React.useState(0);
  const [isPending, startTransition] = React.useTransition();

  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  const finish = (silent = false, redirect = true) => {
    startTransition(async () => {
      const res = await completeOnboarding();
      if (!res.ok && !silent) {
        toast.error(res.error);
        return;
      }
      setStep(0);
      if (redirect) router.replace("/dashboard");
      router.refresh();
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) finish(true);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Icon className="size-5" />
          </div>
          <DialogTitle>{current.title}</DialogTitle>
          <DialogDescription>{current.description}</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-1.5">
          {STEPS.map((_, index) => (
            <span
              key={index}
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                index <= step ? "bg-primary" : "bg-muted"
              }`}
            />
          ))}
        </div>

        {current.href && current.cta && (
          <Button
            render={<Link href={current.href} />}
            variant="outline"
            size="sm"
            className="w-full gap-1.5"
            onClick={() => finish(true, false)}
          >
            {current.cta}
            <ChevronRightIcon className="size-4" />
          </Button>
        )}

        <DialogFooter className="mt-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => finish(true)}
          >
            Lewati
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={step === 0 || isPending}
              onClick={() => setStep((value) => Math.max(value - 1, 0))}
              className="gap-1"
            >
              <ChevronLeftIcon className="size-4" />
              Sebelumnya
            </Button>
            {isLast ? (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => finish()}
              >
                Selesai
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={isPending}
                onClick={() => setStep((value) => value + 1)}
                className="gap-1"
              >
                Lanjut
                <ChevronRightIcon className="size-4" />
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
