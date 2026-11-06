// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
"use client";

import * as React from "react";
import {
  AlertTriangleIcon,
  FileTextIcon,
  Loader2Icon,
} from "lucide-react";
import { signInWithGoogle } from "@/lib/auth/actions";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

function GoogleIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="currentColor"
        d="M12 10.2v3.9h5.5c-.24 1.4-1.66 4.1-5.5 4.1-3.3 0-6-2.75-6-6.15S8.7 5.9 12 5.9c1.9 0 3.15.8 3.87 1.5l2.64-2.55C16.9 3.3 14.7 2.3 12 2.3 6.7 2.3 2.4 6.6 2.4 12S6.7 21.7 12 21.7c5.55 0 9.22-3.9 9.22-9.4 0-.63-.07-1.1-.16-1.6H12z"
      />
    </svg>
  );
}

function TermsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <AlertTriangleIcon className="size-5" />
          </div>
          <DialogTitle>Syarat &amp; Ketentuan</DialogTitle>
          <DialogDescription>
            Ketentuan penggunaan Ainzz&apos;s Planner selama masa pengembangan.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm text-muted-foreground">
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
            Ainzz&apos;s Planner masih dalam tahap pengembangan. Fitur, data, dan
            tampilan dapat berubah atau terganggu tanpa pemberitahuan terlebih
            dahulu.
          </p>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              1. Status pengembangan
            </h3>
            <p className="leading-relaxed">
              Aplikasi ini disediakan untuk membantu pencatatan keuangan pribadi
              selama masa pengembangan. Kami tidak menjamin ketersediaan,
              keakuratan, atau kelengkapan fitur pada setiap waktu.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              2. Risiko penggunaan
            </h3>
            <p className="leading-relaxed">
              Gunakan aplikasi ini dengan hati-hati. Jangan menjadikannya
              satu-satunya sumber catatan keuangan atau dasar untuk keputusan
              finansial penting. Selalu simpan cadangan catatan penting Anda di
              tempat lain.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              3. Informasi sensitif
            </h3>
            <p className="leading-relaxed">
              Jangan memasukkan nomor kartu, kredensial perbankan, atau data
              pribadi sensitif lain yang tidak diperlukan untuk pencatatan
              keuangan.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="text-sm font-semibold text-foreground">
              4. Perubahan ketentuan
            </h3>
            <p className="leading-relaxed">
              Ketentuan ini dapat diperbarui seiring perkembangan aplikasi.
              Dengan terus menggunakan aplikasi, Anda memahami risiko penggunaan
              selama masa pengembangan.
            </p>
          </section>

          <p className="text-xs text-muted-foreground">
            Terakhir diperbarui: 3 November 2026.
          </p>
        </div>

        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Saya mengerti
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function LoginPanel({ deleted = false }: { deleted?: boolean }) {
  const [agreed, setAgreed] = React.useState(false);
  const [termsOpen, setTermsOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!agreed || isPending) return;

    startTransition(async () => {
      await signInWithGoogle();
    });
  };

  return (
    <>
      {deleted ? (
        <p className="w-full max-w-xs rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-center text-xs text-emerald-700 dark:text-emerald-400">
          Akun dan seluruh data Anda telah dihapus.
        </p>
      ) : null}

      <div className="flex flex-col items-center gap-3 text-center">
        <BrandLogo className="size-14 rounded-2xl shadow-sm ring-1 ring-border" priority />
        <h1 className="text-2xl font-semibold tracking-tight">Ainzz&apos;s Planner</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Lacak pengeluaran, atur anggaran, dan capai target tabunganmu dalam
          satu tempat.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-xs flex-col gap-3"
      >
        <Button
          type="submit"
          className="w-full gap-2"
          size="lg"
          disabled={!agreed || isPending}
        >
          {isPending ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          {isPending ? "Mengalihkan..." : "Lanjut dengan Google"}
        </Button>

        <div className="flex items-start gap-2 text-left">
          <input
            id="login-terms"
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            disabled={isPending}
            className="mt-0.5 size-4 shrink-0 rounded border-input accent-brand"
          />
          <div className="space-y-1">
            <Label
              htmlFor="login-terms"
              className="text-xs font-normal leading-relaxed text-muted-foreground"
            >
              Saya telah membaca dan menyetujui Syarat &amp; Ketentuan.
            </Label>
            <button
              type="button"
              onClick={() => setTermsOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand underline-offset-4 hover:underline"
            >
              <FileTextIcon className="size-3" />
              Baca Syarat &amp; Ketentuan
            </button>
          </div>
        </div>

        {!agreed ? (
          <p className="text-center text-[11px] text-muted-foreground">
            Centang persetujuan untuk melanjutkan.
          </p>
        ) : null}
      </form>

      <TermsDialog open={termsOpen} onOpenChange={setTermsOpen} />
    </>
  );
}
