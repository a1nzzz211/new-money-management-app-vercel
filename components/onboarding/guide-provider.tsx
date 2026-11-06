"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OnboardingDialog } from "@/components/onboarding/onboarding-dialog";
import { GuideTourOverlay } from "@/components/onboarding/guide-tour";
import {
  GuideContext,
  type GuideContextValue,
} from "@/components/onboarding/guide-context";
import { completeOnboarding } from "@/lib/actions/profile";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  GUIDE_TOUR_MAP,
  clampTourStep,
  clearActiveTour,
  getGuideTourMap,
  getMainGuideSteps,
  readActiveTour,
  readMainStep,
  readTourProgress,
  storeActiveTour,
  storeMainStep,
  writeTourProgress,
  type GuideTourId,
  type TourProgress,
} from "@/lib/guide-tours";

interface GuideProviderProps {
  initialOpen: boolean;
  children: React.ReactNode;
}

interface TourSession {
  id: GuideTourId | null;
  step: number;
}

const subscribeNoop = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

function readInitialSession(pathname: string): TourSession {
  const active = readActiveTour();
  if (!active) return { id: null, step: 0 };

  const tour = GUIDE_TOUR_MAP[active];
  if (!tour || (tour.route !== null && tour.route !== pathname)) {
    clearActiveTour();
    return { id: null, step: 0 };
  }

  const savedProgress = readTourProgress();
  const entry = savedProgress[active];
  return {
    id: active,
    step: entry?.completed
      ? 0
      : clampTourStep(active, entry?.step ?? 0),
  };
}

export function GuideProvider({
  initialOpen,
  children,
}: GuideProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale } = useI18n();
  const tourMap = getGuideTourMap(locale);
  const mainSteps = getMainGuideSteps(locale);
  const forcedOpen = searchParams.get("panduan") === "1";

  const hydrated = React.useSyncExternalStore(
    subscribeNoop,
    getClientSnapshot,
    getServerSnapshot,
  );

  const [mainOpen, setMainOpen] = React.useState(false);
  const [mainStep, setMainStep] = React.useState(() => readMainStep());
  const [progress, setProgress] = React.useState<TourProgress>(() =>
    readTourProgress(),
  );
  const [tourSession, setTourSession] = React.useState<TourSession>(() =>
    readInitialSession(pathname),
  );

  React.useEffect(() => {
    if (!initialOpen) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setMainOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, [initialOpen]);

  React.useEffect(() => {
    if (!forcedOpen) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) setMainOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, [forcedOpen]);

  const cleanGuideParam = React.useCallback(() => {
    if (!forcedOpen) return;

    const params = new URLSearchParams(searchParams.toString());
    params.delete("panduan");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }, [forcedOpen, pathname, router, searchParams]);

  const dismissMain = React.useCallback(() => {
    setMainOpen(false);
    cleanGuideParam();
  }, [cleanGuideParam]);

  const closeMain = React.useCallback(() => {
    dismissMain();
    void completeOnboarding();
  }, [dismissMain]);

  const openGuide = React.useCallback((options?: { restart?: boolean }) => {
    if (options?.restart) {
      setMainStep(0);
      storeMainStep(0);
    }
    clearActiveTour();
    setTourSession({ id: null, step: 0 });
    setMainOpen(true);
  }, []);

  const startTour = React.useCallback(
    (tourId: GuideTourId) => {
      const tour = tourMap[tourId];
      if (!tour) return;

      const entry = progress[tourId];
      const nextStep =
        entry && !entry.completed
          ? clampTourStep(tourId, entry.step)
          : 0;

      if (entry?.completed) {
        const resetProgress = {
          ...progress,
          [tourId]: { step: 0, completed: false },
        } satisfies TourProgress;
        setProgress(resetProgress);
        writeTourProgress(resetProgress);
      }

      setMainOpen(false);
      setTourSession({ id: tourId, step: nextStep });
      storeActiveTour(tourId);

      if (tour.route && pathname !== tour.route) {
        router.push(tour.route);
      } else {
        cleanGuideParam();
      }
    },
    [cleanGuideParam, pathname, progress, router, tourMap],
  );

  const changeTourStep = React.useCallback(
    (next: number) => {
      const tourId = tourSession.id;
      if (!tourId) return;

      const step = clampTourStep(tourId, next);
      setTourSession((previous) => ({ ...previous, step }));
      setProgress((previous) => {
        const updated = {
          ...previous,
          [tourId]: {
            step,
            completed: previous[tourId]?.completed ?? false,
          },
        } satisfies TourProgress;
        writeTourProgress(updated);
        return updated;
      });
    },
    [tourSession.id],
  );

  const closeTour = React.useCallback(() => {
    setTourSession({ id: null, step: 0 });
    clearActiveTour();
  }, []);

  const backToMain = React.useCallback(() => {
    closeTour();
    setMainOpen(true);
  }, [closeTour]);

  const completeTour = React.useCallback(() => {
    const tourId = tourSession.id;
    if (tourId) {
      const lastStep = tourMap[tourId].steps.length - 1;
      setProgress((previous) => {
        const updated = {
          ...previous,
          [tourId]: { step: lastStep, completed: true },
        } satisfies TourProgress;
        writeTourProgress(updated);
        return updated;
      });
    }

    closeTour();
    setMainOpen(true);
  }, [closeTour, tourSession.id, tourMap]);

  const changeMainStep = React.useCallback((next: number) => {
    const step = Math.min(
      Math.max(next, 0),
      mainSteps.length - 1,
    );
    setMainStep(step);
    storeMainStep(step);
  }, [mainSteps.length]);

  const restartMain = React.useCallback(() => {
    setMainStep(0);
    storeMainStep(0);
  }, []);

  const contextValue = React.useMemo<GuideContextValue>(
    () => ({ openGuide, startTour }),
    [openGuide, startTour],
  );

  const activeTour = tourSession.id
    ? tourMap[tourSession.id]
    : null;
  const visibleTour =
    activeTour &&
    (activeTour.route === null || activeTour.route === pathname)
      ? activeTour
      : null;

  return (
    <GuideContext.Provider value={contextValue}>
      {children}

      {hydrated ? (
        <OnboardingDialog
          open={mainOpen}
          step={mainStep}
          progress={progress}
          onStepChange={changeMainStep}
          onClose={closeMain}
          onStartTour={startTour}
          onRestart={restartMain}
        />
      ) : null}

      {hydrated && visibleTour ? (
        <GuideTourOverlay
          key={visibleTour.id}
          tour={visibleTour}
          step={tourSession.step}
          onStepChange={changeTourStep}
          onClose={closeTour}
          onComplete={completeTour}
          onBackToMain={backToMain}
        />
      ) : null}
    </GuideContext.Provider>
  );
}
