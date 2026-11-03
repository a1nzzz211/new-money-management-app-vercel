"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { reopenOnboarding } from "@/lib/actions/profile";
import { toast } from "sonner";
import { BookOpenIcon, Loader2Icon } from "lucide-react";

export function GuideCard() {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const handleOpen = () => {
    startTransition(async () => {
      const res = await reopenOnboarding();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Panduan akan ditampilkan di Dashboard");
      router.push("/dashboard?panduan=1");
    });
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
          <BookOpenIcon className="size-4" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">Panduan aplikasi</p>
          <p className="text-xs text-muted-foreground">
            Buka lagi panduan penggunaan fitur untuk pertama kali atau saat
            butuh pengingat.
          </p>
        </div>
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={handleOpen}
        disabled={isPending}
        className="gap-1.5 self-start sm:self-auto"
      >
        {isPending ? (
          <Loader2Icon className="size-4 animate-spin" />
        ) : (
          <BookOpenIcon className="size-4" />
        )}
        Tampilkan Panduan
      </Button>
    </div>
  );
}
