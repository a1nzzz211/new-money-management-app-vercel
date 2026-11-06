"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { completeOnboarding } from "@/lib/actions/profile";
import {
  GUIDE_TOURS,
  MAIN_GUIDE_STEPS,
  type GuideTourId,
  type TourProgress,
} from "@/lib/guide-tours";
import { toast } from "sonner";
import {
  BookOpenIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleIcon,
  RotateCcwIcon,
} from "lucide-react";

interface OnboardingDialogProps {
  open: boolean;
  step: number;
  progress: TourProgress;
  onStepChange: (step: number) => void;
  onClose: () => void;
  onStartTour: (tourId: GuideTourId) => void;
  onRestart: () => void;
}

type GuideTab = "flow" | "features";

function tourStatus(entry: TourProgress[GuideTourId]) {
  if (entry?.completed) {
    return {
      label: "Selesai",
      action: "Ulangi",
      badge: "border-transparent bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      Icon: CheckCircle2Icon,
    };
  }

  if (entry && entry.step > 0) {
    return {
      label: "Sedang dipelajari",
      action: "Lanjutkan",
      badge: "border-transparent bg-amber-500/10 text-amber-600 dark:text-amber-400",
      Icon: CircleIcon,
    };
  }

  return {
    label: "Belum dimulai",
    action: "Mulai tur",
    badge: "border-transparent bg-muted text-muted-foreground",
    Icon: CircleIcon,
  };
}

export function OnboardingDialog({
  open,
  step,
  progress,
  onStepChange,
  onClose,
  onStartTour,
  onRestart,
}: OnboardingDialogProps) {
  const [tab, setTab] = React.useState<GuideTab>("flow");
  const [isPending, startTransition] = React.useTransition();

  const safeStep = Math.min(Math.max(step, 0), MAIN_GUIDE_STEPS.length - 1);
  const current = MAIN_GUIDE_STEPS[safeStep];
  const Icon = current.icon;
  const isLast = safeStep === MAIN_GUIDE_STEPS.length - 1;

  const startTour = (tourId: GuideTourId) => {
    startTransition(async () => {
      const res = await completeOnboarding();
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      onStartTour(tourId);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BookOpenIcon className="size-5" />
          </div>
          <DialogTitle>Panduan Ainzz&apos;s Planner</DialogTitle>
          <DialogDescription>
            Ikuti alur yang disarankan, atau pilih fitur mana pun untuk melihat
            tur halamannya langkah demi langkah.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-1 rounded-lg bg-muted p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("flow")}
            className={`flex-1 rounded-md px-2.5 py-1.5 transition-colors ${
              tab === "flow"
                ? "bg-background font-semibold text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Alur awal
          </button>
          <button
            type="button"
            onClick={() => setTab("features")}
            className={`flex-1 rounded-md px-2.5 py-1.5 transition-colors ${
              tab === "features"
                ? "bg-background font-semibold text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Semua fitur
          </button>
        </div>

        {tab === "flow" ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Langkah {safeStep + 1} dari {MAIN_GUIDE_STEPS.length}
              </p>
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">
                    {current.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {current.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {MAIN_GUIDE_STEPS.map((_, index) => (
                <span
                  key={index}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    index <= safeStep ? "bg-primary" : "bg-muted"
                  }`}
                />
              ))}
            </div>

            {current.tourId && current.cta ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-1.5"
                disabled={isPending}
                onClick={() => startTour(current.tourId as GuideTourId)}
              >
                {current.cta}
                <ChevronRightIcon className="size-4" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => setTab("features")}
              >
                Jelajahi semua fitur
                <ChevronRightIcon className="size-4" />
              </Button>
            )}

            <button
              type="button"
              onClick={() => setTab("features")}
              className="self-start text-xs font-medium text-primary hover:underline"
            >
              Lihat panduan semua fitur
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {GUIDE_TOURS.length}
                </span>{" "}
                tur fitur tersedia
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                onClick={onRestart}
              >
                <RotateCcwIcon className="size-3.5" />
                Mulai ulang panduan
              </Button>
            </div>

            <div className="flex max-h-[52svh] flex-col gap-1.5 overflow-y-auto pr-1">
              {GUIDE_TOURS.map((tour) => {
                const entry = progress[tour.id];
                const status = tourStatus(entry);
                const TourIcon = tour.icon;
                const StatusIcon = status.Icon;

                return (
                  <div
                    key={tour.id}
                    className="flex flex-col gap-2 rounded-lg border bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <TourIcon className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-sm font-medium text-foreground">
                            {tour.label}
                          </p>
                          <Badge
                            variant="secondary"
                            className={`gap-1 text-[10px] font-medium ${status.badge}`}
                          >
                            <StatusIcon className="size-3" />
                            {status.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {tour.description}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      variant={entry?.completed ? "outline" : "default"}
                      className="shrink-0 gap-1 self-start sm:self-auto"
                      disabled={isPending}
                      onClick={() => startTour(tour.id)}
                    >
                      {status.action}
                      <ChevronRightIcon className="size-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <DialogFooter className="mt-2 sm:justify-between">
          {tab === "flow" ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isPending}
                onClick={onClose}
              >
                Lewati
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={safeStep === 0 || isPending}
                  onClick={() => onStepChange(safeStep - 1)}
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
                    onClick={onClose}
                  >
                    Selesai
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => onStepChange(safeStep + 1)}
                    className="gap-1"
                  >
                    Lanjut
                    <ChevronRightIcon className="size-4" />
                  </Button>
                )}
              </div>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setTab("flow")}
              >
                Kembali ke alur
              </Button>
              <Button type="button" size="sm" onClick={onClose}>
                Tutup
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
