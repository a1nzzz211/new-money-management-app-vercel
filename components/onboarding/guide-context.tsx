"use client";

import * as React from "react";
import type { GuideTourId } from "@/lib/guide-tours";

export interface GuideContextValue {
  openGuide: (options?: { restart?: boolean }) => void;
  startTour: (tourId: GuideTourId) => void;
}

export const GuideContext = React.createContext<GuideContextValue | null>(null);

export function useGuide(): GuideContextValue {
  const value = React.useContext(GuideContext);
  if (!value) {
    throw new Error("useGuide must be used inside GuideProvider");
  }
  return value;
}
