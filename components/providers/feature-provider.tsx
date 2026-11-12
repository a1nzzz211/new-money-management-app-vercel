"use client";

import * as React from "react";
import { isFeatureEnabled, type FeatureKey } from "@/lib/features";

const FeatureContext = React.createContext<{
  features: Record<string, boolean>;
} | null>(null);

export function FeatureProvider({
  features,
  children,
}: {
  features: Record<string, boolean>;
  children: React.ReactNode;
}) {
  const value = React.useMemo(() => ({ features }), [features]);
  return (
    <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>
  );
}

/**
 * Missing provider reads as "off", so a lab can never leak by accident.
 * This only decides what to render. Server actions re-check the gate.
 */
export function useFeature(key: FeatureKey): boolean {
  const context = React.useContext(FeatureContext);
  return isFeatureEnabled(context, key);
}
