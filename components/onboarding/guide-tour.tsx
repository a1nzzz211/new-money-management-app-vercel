"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";
import type { GuideTour } from "@/lib/guide-tours";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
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

const MOBILE_BREAKPOINT = 640;
const CARD_WIDTH = 360;
const MARGIN = 16;
const GAP = 14;
const SCROLL_SETTLE_TIMEOUT = 600;
const TARGET_RETRY_LIMIT = 25;
const TARGET_RETRY_DELAY = 120;
const SCROLL_IDLE_DELAY = 140;

const MOTION_TRANSITION =
  "left 200ms ease-out, top 200ms ease-out, width 200ms ease-out, height 200ms ease-out, opacity 150ms ease-out";
const OPACITY_TRANSITION = "opacity 150ms ease-out";

interface CardPosition {
  left: number;
  top: number;
  width: number;
}

interface Viewport {
  width: number;
  height: number;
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

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), Math.max(max, min));
}

function computeCardPosition(
  targetRect: DOMRect | null,
  viewport: Viewport,
  cardHeight: number,
): CardPosition {
  const maxWidth = Math.max(viewport.width - MARGIN * 2, 0);

  if (!targetRect) {
    const width = Math.min(400, maxWidth);
    return {
      left: clamp(
        (viewport.width - width) / 2,
        MARGIN,
        viewport.width - width - MARGIN,
      ),
      top: clamp(
        (viewport.height - cardHeight) / 2,
        MARGIN,
        viewport.height - cardHeight - MARGIN,
      ),
      width,
    };
  }

  const width = Math.min(CARD_WIDTH, maxWidth);
  const centeredLeft = clamp(
    targetRect.left + targetRect.width / 2 - width / 2,
    MARGIN,
    viewport.width - width - MARGIN,
  );
  const centeredTop = clamp(
    targetRect.top + targetRect.height / 2 - cardHeight / 2,
    MARGIN,
    viewport.height - cardHeight - MARGIN,
  );

  const below: CardPosition = {
    left: centeredLeft,
    top: targetRect.bottom + GAP,
    width,
  };
  const above: CardPosition = {
    left: centeredLeft,
    top: targetRect.top - cardHeight - GAP,
    width,
  };
  const right: CardPosition = {
    left: targetRect.right + GAP,
    top: centeredTop,
    width,
  };
  const left: CardPosition = {
    left: targetRect.left - width - GAP,
    top: centeredTop,
    width,
  };

  const fits = {
    below: below.top + cardHeight <= viewport.height - MARGIN,
    above: above.top >= MARGIN,
    right: right.left + width <= viewport.width - MARGIN,
    left: left.left >= MARGIN,
  };

  // Prefer the side with the most natural reading flow, but never cover the
  // highlighted element when a free side exists.
  const preferred = fits.below
    ? below
    : fits.above
      ? above
      : fits.right
        ? right
        : fits.left
          ? left
          : null;

  if (preferred) return preferred;

  // Nothing fits cleanly (e.g. a target taller than the viewport). Fall back
  // to the side with the most free space and clamp it into the viewport.
  const fallback = [
    {
      position: below,
      space: viewport.height - MARGIN - targetRect.bottom - GAP,
    },
    { position: above, space: targetRect.top - GAP - MARGIN },
    {
      position: right,
      space: viewport.width - MARGIN - targetRect.right - GAP,
    },
    { position: left, space: targetRect.left - GAP - MARGIN },
  ].sort((a, b) => b.space - a.space)[0].position;

  return {
    left: clamp(fallback.left, MARGIN, viewport.width - width - MARGIN),
    top: clamp(fallback.top, MARGIN, viewport.height - cardHeight - MARGIN),
    width,
  };
}

export function GuideTourOverlay({
  tour,
  step,
  onStepChange,
  onClose,
  onComplete,
  onBackToMain,
}: GuideTourOverlayProps) {
  const { t } = useI18n();
  const safeStep = Math.min(Math.max(step, 0), tour.steps.length - 1);
  const current = tour.steps[safeStep];
  const TourIcon = tour.icon;
  const isLast = safeStep === tour.steps.length - 1;
  const progress = ((safeStep + 1) / tour.steps.length) * 100;

  const cardRef = React.useRef<HTMLDivElement>(null);
  const dragRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originLeft: number;
    originTop: number;
  } | null>(null);

  const [targetRect, setTargetRect] = React.useState<DOMRect | null>(null);
  const [ready, setReady] = React.useState(() => !current.target);
  const [missing, setMissing] = React.useState(() => !current.target);
  const [measuredOnce, setMeasuredOnce] = React.useState(
    () => !current.target,
  );
  const [motionReady, setMotionReady] = React.useState(false);
  const [isScrolling, setIsScrolling] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const [manualPos, setManualPos] = React.useState<{
    left: number;
    top: number;
  } | null>(null);
  const [lastStep, setLastStep] = React.useState(safeStep);
  const [isMobile, setIsMobile] = React.useState(
    () => typeof window !== "undefined" && window.innerWidth < MOBILE_BREAKPOINT,
  );
  const [reduceMotion, setReduceMotion] = React.useState(false);
  const [cardHeight, setCardHeight] = React.useState(220);
  const [viewport, setViewport] = React.useState<Viewport>(() =>
    typeof window === "undefined"
      ? { width: 1280, height: 800 }
      : { width: window.innerWidth, height: window.innerHeight },
  );

  // Reset per-step interaction state during render so a new step always
  // starts from automatic placement (no setState-in-effect cascade).
  if (lastStep !== safeStep) {
    setLastStep(safeStep);
    setManualPos(null);
    setMissing(false);
  }

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  React.useEffect(() => {
    const update = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    };
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Measure the target for the current step. The previous rect is kept until
  // the new one is available so the card glides between steps instead of
  // flashing at the center of the screen.
  React.useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const frames: number[] = [];
    const selector = current.target;

    if (!selector) {
      return () => {
        cancelled = true;
      };
    }

    const finish = (rect: DOMRect | null) => {
      if (rect && rect.width > 0 && rect.height > 0) {
        setTargetRect(rect);
        setMissing(false);
      } else {
        setTargetRect(null);
        setMissing(true);
      }
      setMeasuredOnce(true);
      setReady(true);
    };

    const attempt = (tries: number) => {
      if (cancelled) return;

      const element = findVisibleTarget(selector);
      if (!element) {
        if (tries < TARGET_RETRY_LIMIT) {
          timers.push(
            window.setTimeout(
              () => attempt(tries + 1),
              TARGET_RETRY_DELAY,
            ),
          );
        } else {
          finish(null);
        }
        return;
      }

      const initial = element.getBoundingClientRect();
      const fullyVisible =
        initial.top >= MARGIN &&
        initial.bottom <= window.innerHeight - MARGIN;

      if (!fullyVisible) {
        element.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }

      // Wait until the smooth scroll settles before measuring, otherwise the
      // rect can be captured mid-scroll and the card lands in the wrong spot.
      let lastTop = element.getBoundingClientRect().top;
      let lastLeft = element.getBoundingClientRect().left;
      let stableFrames = 0;
      let moved = false;
      const startedAt = performance.now();

      const settle = () => {
        if (cancelled) return;

        const rect = element.getBoundingClientRect();
        const shifted =
          Math.abs(rect.top - lastTop) >= 0.5 ||
          Math.abs(rect.left - lastLeft) >= 0.5;

        if (shifted) {
          moved = true;
          stableFrames = 0;
        } else if (moved || fullyVisible) {
          stableFrames += 1;
        }
        lastTop = rect.top;
        lastLeft = rect.left;

        if (
          stableFrames >= 2 ||
          performance.now() - startedAt > SCROLL_SETTLE_TIMEOUT
        ) {
          finish(rect);
          return;
        }

        frames.push(window.requestAnimationFrame(settle));
      };

      if (reduceMotion) {
        timers.push(window.setTimeout(settle, 0));
      } else {
        frames.push(window.requestAnimationFrame(settle));
      }
    };

    attempt(0);

    return () => {
      cancelled = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      frames.forEach((frame) => window.cancelAnimationFrame(frame));
    };
  }, [current.target, safeStep, tour.id, reduceMotion]);

  // Keep the spotlight glued to the target while the page scrolls or resizes.
  React.useEffect(() => {
    if (!current.target) return;

    let idleTimer: number | null = null;

    const update = (clampDraggedCard: boolean) => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      setIsScrolling(true);
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(
        () => setIsScrolling(false),
        SCROLL_IDLE_DELAY,
      );

      // Keep a dragged card inside the viewport when the window changes.
      if (clampDraggedCard) {
        setManualPos((previous) => {
          if (!previous) return previous;

          const width = cardRef.current?.offsetWidth ?? CARD_WIDTH;
          const height = cardRef.current?.offsetHeight ?? cardHeight;
          const left = clamp(
            previous.left,
            MARGIN,
            window.innerWidth - width - MARGIN,
          );
          const top = clamp(
            previous.top,
            MARGIN,
            window.innerHeight - height - MARGIN,
          );
          return left === previous.left && top === previous.top
            ? previous
            : { left, top };
        });
      }

      const element = findVisibleTarget(current.target as string);
      if (!element) {
        setMissing(true);
        return;
      }

      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setTargetRect(rect);
        setMissing(false);
      }
    };

    const handleScroll = () => update(false);
    const handleResize = () => update(true);

    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleResize);
    return () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleResize);
    };
  }, [current.target, safeStep, cardHeight]);

  React.useLayoutEffect(() => {
    const element = cardRef.current;
    if (!element) return;

    const height = element.offsetHeight;
    setCardHeight((previous) =>
      previous === height ? previous : height,
    );
  }, [safeStep, ready, missing, isMobile]);

  React.useEffect(() => {
    if (!measuredOnce) return;

    const frame = window.requestAnimationFrame(() => setMotionReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, [measuredOnce]);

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

  const handleDragStart = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (isMobile || event.button !== 0) return;

    const origin = event.target as HTMLElement;
    if (origin.closest("button, a, input, select, textarea")) return;

    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originLeft: rect.left,
      originTop: rect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    event.preventDefault();
  };

  const handleDragMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const card = cardRef.current;
    const width = card?.offsetWidth ?? CARD_WIDTH;
    const height = card?.offsetHeight ?? cardHeight;
    const left = clamp(
      drag.originLeft + event.clientX - drag.startX,
      MARGIN,
      window.innerWidth - width - MARGIN,
    );
    const top = clamp(
      drag.originTop + event.clientY - drag.startY,
      MARGIN,
      window.innerHeight - height - MARGIN,
    );

    setManualPos({ left, top });
  };

  const handleDragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const hasTarget = Boolean(current.target);
  const resolvedTargetRect = hasTarget ? targetRect : null;
  const cardVisible = !hasTarget || measuredOnce;

  const spotlight = resolvedTargetRect
    ? {
        left: Math.max(resolvedTargetRect.left - 8, 8),
        top: Math.max(resolvedTargetRect.top - 8, 8),
        width: Math.min(
          resolvedTargetRect.width + 16,
          viewport.width - 16,
        ),
        height: Math.min(
          resolvedTargetRect.height + 16,
          viewport.height - 16,
        ),
      }
    : null;

  const animate =
    motionReady && !isMobile && !isScrolling && !dragging && !reduceMotion;

  const autoPosition = computeCardPosition(
    resolvedTargetRect,
    viewport,
    cardHeight,
  );

  const cardStyle: React.CSSProperties = isMobile
    ? {
        left: MARGIN,
        right: MARGIN,
        bottom: MARGIN,
        width: "auto",
        opacity: 1,
        transition: OPACITY_TRANSITION,
      }
    : {
        left: manualPos?.left ?? autoPosition.left,
        top: manualPos?.top ?? autoPosition.top,
        width: autoPosition.width,
        opacity: cardVisible ? 1 : 0,
        pointerEvents: cardVisible ? undefined : "none",
        transition: animate ? MOTION_TRANSITION : OPACITY_TRANSITION,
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
            transition: animate ? MOTION_TRANSITION : undefined,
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
        <div
          onPointerDown={handleDragStart}
          onPointerMove={handleDragMove}
          onPointerUp={handleDragEnd}
          onPointerCancel={handleDragEnd}
          title={
            isMobile ? undefined : t.guideDrag
          }
          className="flex items-start justify-between gap-2 sm:cursor-grab sm:select-none sm:active:cursor-grabbing"
        >
          <div className="flex min-w-0 items-center gap-2 text-[11px] text-muted-foreground">
            <GripVerticalIcon
              aria-hidden="true"
              className="hidden size-3.5 shrink-0 text-muted-foreground/70 sm:block"
            />
            <TourIcon className="size-4 shrink-0 text-primary" />
            <span className="truncate font-medium text-foreground">
              {tour.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">
              {t.guideStep} {safeStep + 1} {t.guideOf} {tour.steps.length}
            </span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={onClose}
            aria-label={t.guideCloseTour}
            className="shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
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
              {t.guideOptionalMissing}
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
            {t.guideBackToGuide}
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
                {t.guidePrevious}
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
              {isLast ? t.guideDone : t.guideNext}
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
