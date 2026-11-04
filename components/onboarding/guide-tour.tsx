"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import type { GuideTour } from "@/lib/guide-tours";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon,
} from "lucide-react";

interface GuideTourOverlayProps {
  tour: GuideTour;
  step: number;
  onStepChange: (step: number) => void;
  onClose: () => void;
  onComplete: () => void;
  onBackToMain: () => void;
}

function findVisibleTarget(selector?: string): HTMLElement | null {
  if (!selector || typeof document === "undefined") return null;

  const nodes = Array.from(
    document.querySelectorAll<HTMLElement>(selector),
  );

  for (const node of nodes) {
    const rect = node.getBoundingClientRect();
    const style = window.getComputedStyle(node);
    if (
      rect.width > 0 &&
      rect.height > 0 &&
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      style.opacity !== "0"
    ) {
      return node;
    }
  }

  return null;
}

export function GuideTourOverlay({
  tour,
  step,
  onStepChange,
  onClose,
  onComplete,
  onBackToMain,
}: GuideTourOverlayProps) {
  const safeStep = Math.min(Math.max(step, 0), tour.steps.length - 1);
  const current = tour.steps[safeStep];
  const TourIcon = tour.icon;
  const isLast = safeStep === tour.steps.length - 1;
  const progress = ((safeStep + 1) / tour.steps.length) * 100;

  const cardRef = React.useRef<HTMLDivElement>(null);
  const [targetRect, setTargetRect] = React.useState<DOMRect | null>(null);
  const [ready, setReady] = React.useState(() => !current.target);
  const [missing, setMissing] = React.useState(() => !current.target);
  const [isMobile, setIsMobile] = React.useState(
    () => typeof window !== "undefined" && window.innerWidth < 640,
  );
  const [cardHeight, setCardHeight] = React.useState(220);
  const [viewport, setViewport] = React.useState(() =>
    typeof window === "undefined"
      ? { width: 1280, height: 800 }
      : { width: window.innerWidth, height: window.innerHeight },
  );

  React.useEffect(() => {
    const update = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setIsMobile(window.innerWidth < 640);
    };
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const selector = current.target;

    if (!selector) {
      return () => {
        cancelled = true;
      };
    }

    const attempt = (tries: number) => {
      if (cancelled) return;

      const element = findVisibleTarget(selector);
      if (!element) {
        if (tries < 25) {
          timers.push(
            window.setTimeout(() => attempt(tries + 1), 120),
          );
        } else {
          setMissing(true);
          setReady(true);
        }
        return;
      }

      element.scrollIntoView({
        block: "center",
        inline: "nearest",
        behavior: reduceMotion ? "auto" : "smooth",
      });

      timers.push(
        window.setTimeout(
          () => {
            if (cancelled) return;

            const rect = element.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              setTargetRect(rect);
              setMissing(false);
            } else {
              setMissing(true);
            }
            setReady(true);
          },
          reduceMotion ? 0 : 280,
        ),
      );
    };

    attempt(0);

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [current.target, safeStep, tour.id]);

  React.useEffect(() => {
    if (!current.target) return;

    const update = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setIsMobile(window.innerWidth < 640);

      const element = findVisibleTarget(current.target as string);
      if (!element) {
        setTargetRect(null);
        setMissing(true);
        return;
      }

      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTargetRect(rect);
        setMissing(false);
      }
    };

    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [current.target, safeStep]);

  React.useLayoutEffect(() => {
    const element = cardRef.current;
    if (!element) return;

    const height = element.offsetHeight;
    setCardHeight((previous) =>
      previous === height ? previous : height,
    );
  }, [safeStep, ready, missing, isMobile]);

  React.useEffect(() => {
    if (!ready) return;
    cardRef.current?.focus();
  }, [safeStep, ready]);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (isLast) onComplete();
        else onStepChange(safeStep + 1);
        return;
      }

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        if (safeStep > 0) onStepChange(safeStep - 1);
        return;
      }

      if (event.key !== "Tab" || !cardRef.current) return;

      const focusables = Array.from(
        cardRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => !element.hasAttribute("disabled"));

      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isLast,
    onClose,
    onComplete,
    onStepChange,
    safeStep,
  ]);

  const margin = 16;
  const spotlight = targetRect
    ? {
        left: Math.max(targetRect.left - 8, 8),
        top: Math.max(targetRect.top - 8, 8),
        width: Math.min(targetRect.width + 16, viewport.width - 16),
        height: Math.min(targetRect.height + 16, viewport.height - 16),
      }
    : null;

  const cardStyle: React.CSSProperties = isMobile
    ? { left: margin, right: margin, bottom: margin, width: "auto" }
    : targetRect
      ? (() => {
          const spaceBelow = viewport.height - targetRect.bottom - margin;
          const spaceAbove = targetRect.top - margin;
          const placeBelow =
            spaceBelow >= cardHeight + 14 || spaceBelow >= spaceAbove;
          const top = placeBelow
            ? Math.min(
                targetRect.bottom + 14,
                viewport.height - cardHeight - margin,
              )
            : Math.max(targetRect.top - cardHeight - 14, margin);
          const left = Math.min(
            Math.max(
              targetRect.left + targetRect.width / 2 - 180,
              margin,
            ),
            viewport.width - 360 - margin,
          );

          return { left, top, width: 360 };
        })()
      : {
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)",
          width: Math.min(400, viewport.width - margin * 2),
        };

  return (
    <div className="fixed inset-0 z-[80]" aria-live="polite">
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[79] cursor-default"
        onClick={(event) => event.preventDefault()}
      />

      {spotlight ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[80] rounded-[14px]"
          style={{
            ...spotlight,
            boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.55)",
            outline: "2px solid rgba(255, 255, 255, 0.85)",
            outlineOffset: 1,
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[79] bg-black/55"
        />
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-tour-title"
        aria-describedby="guide-tour-description"
        tabIndex={-1}
        className="fixed z-[90] flex max-h-[calc(100svh-2rem)] flex-col gap-3 overflow-y-auto rounded-xl border bg-popover p-4 text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-foreground">
            <TourIcon className="size-4 shrink-0 text-primary" />
            <span className="truncate font-medium text-foreground">
              {tour.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">
              Langkah {safeStep + 1} dari {tour.steps.length}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onClose}
            aria-label="Tutup tur"
            className="shrink-0 text-muted-foreground hover:text-foreground"
          >
            <XIcon className="size-3.5" />
          </Button>
        </div>

        <div className="flex flex-col gap-1">
          <h3
            id="guide-tour-title"
            className="text-sm font-semibold text-foreground"
          >
            {current.title}
          </h3>
          <p
            id="guide-tour-description"
            className="text-xs leading-relaxed text-muted-foreground"
          >
            {current.description}
          </p>
          {missing && current.optional ? (
            <p className="text-[11px] text-amber-600 dark:text-amber-400">
              Fitur ini belum tampil pada data Anda saat ini. Penjelasan tetap
              ditampilkan.
            </p>
          ) : null}
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          <button
            type="button"
            onClick={onBackToMain}
            className="text-xs font-medium text-primary hover:underline"
          >
            Kembali ke panduan
          </button>

          <div className="flex items-center gap-1.5">
            {safeStep > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onStepChange(safeStep - 1)}
                className="gap-1"
              >
                <ChevronLeftIcon className="size-4" />
                Sebelumnya
              </Button>
            ) : null}

            <Button
              type="button"
              size="sm"
              onClick={
                isLast ? onComplete : () => onStepChange(safeStep + 1)
              }
              className="gap-1"
            >
              {isLast ? "Selesai" : "Lanjut"}
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
