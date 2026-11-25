"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ThumbsDownIcon, ThumbsUpIcon } from "lucide-react";
import { useI18n } from "@/components/providers/i18n-provider";
import { toastError } from "@/components/providers/localized-toast";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { recordFeatureEvent, setFeatureFlag } from "@/lib/actions/profile";
import { labsFeatures, type FeatureKey } from "@/lib/features";
import type { Dictionary } from "@/lib/i18n/dictionaries";

/**
 * One row per lab. Adding a register entry without copy is a type error, so
 * an experiment can never appear here with an empty label.
 */
const LAB_COPY: Record<
  FeatureKey,
  { title: keyof Dictionary; description: keyof Dictionary }
> = {
  auto_savings: {
    title: "labsAutoSavingsTitle",
    description: "labsAutoSavingsDesc",
  },
  budget_preview: {
    title: "labsBudgetPreviewTitle",
    description: "labsBudgetPreviewDesc",
  },
  cash_forecast: {
    title: "labsCashForecastTitle",
    description: "labsCashForecastDesc",
  },
  command_palette: {
    title: "labsCommandPaletteTitle",
    description: "labsCommandPaletteDesc",
  },
  savings_funded_expense: {
    title: "labsSavingsFundingTitle",
    description: "labsSavingsFundingDesc",
  },
  widget_shelf: {
    title: "labsWidgetShelfTitle",
    description: "labsWidgetShelfDesc",
  },
};

export function LabsCard({
  features,
  votes,
}: {
  features: Record<string, boolean>;
  votes: Record<string, "helpful" | "not_helpful">;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [overrides, setOverrides] = React.useState<Record<string, boolean>>(
    {},
  );
  const [pending, setPending] = React.useState<FeatureKey | null>(null);
  const [voted, setVoted] = React.useState<Record<string, boolean>>({});

  // Props stay the source of truth. The override only bridges the gap between
  // the click and the refreshed server render.
  const isOn = (key: FeatureKey) =>
    overrides[key] ?? features[key] === true;

  // A standing vote survives a refresh through the server prop. The local map
  // covers the gap between the click and the next server render.
  const hasVoted = (key: FeatureKey) =>
    voted[key] === true || Boolean(votes[key]);

  const toggle = (key: FeatureKey, next: boolean) => {
    setOverrides((current) => ({ ...current, [key]: next }));
    setPending(key);

    void (async () => {
      const result = await setFeatureFlag({ key, enabled: next });
      setPending(null);

      if (!result.ok) {
        setOverrides((current) => {
          const cleaned = { ...current };
          delete cleaned[key];
          return cleaned;
        });
        toastError(result.error);
        return;
      }

      router.refresh();
    })();
  };

  const vote = async (key: FeatureKey, kind: "helpful" | "not_helpful") => {
    const result = await recordFeatureEvent({ key, kind });
    if (!result.ok) {
      toastError(result.error);
      return;
    }
    setVoted((current) => ({ ...current, [key]: true }));
  };

  return (
    <div className="flex flex-col gap-5">
      {labsFeatures().map((key) => {
        const copy = LAB_COPY[key];
        const on = isOn(key);

        return (
          <div
            key={key}
            className="flex items-start justify-between gap-4"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-sm font-medium text-foreground">
                {t[copy.title]}
              </p>
              <p className="text-xs text-muted-foreground">
                {t[copy.description]}
              </p>

              {on ? (
                hasVoted(key) ? (
                  <p className="pt-1 text-xs text-muted-foreground">
                    {t.labsThanks}
                  </p>
                ) : (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">
                      {t.labsHelpful}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t.labsVoteUp}
                      title={t.labsVoteUp}
                      onClick={() => void vote(key, "helpful")}
                    >
                      <ThumbsUpIcon />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t.labsVoteDown}
                      title={t.labsVoteDown}
                      onClick={() => void vote(key, "not_helpful")}
                    >
                      <ThumbsDownIcon />
                    </Button>
                  </div>
                )
              ) : null}
            </div>

            <Switch
              checked={on}
              onCheckedChange={(next) => toggle(key, next)}
              disabled={pending === key}
              aria-label={t[copy.title]}
            />
          </div>
        );
      })}
    </div>
  );
}
