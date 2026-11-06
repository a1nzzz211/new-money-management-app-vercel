"use client";

import { Button } from "@/components/ui/button";
import { useGuide } from "@/components/onboarding/guide-context";
import { useI18n } from "@/components/providers/i18n-provider";
import { BookOpenIcon } from "lucide-react";

export function GuideHelpButton() {
  const { openGuide } = useGuide();
  const { t } = useI18n();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={() => openGuide()}
      aria-label={t.guideOpen}
      title={t.guideOpen}
      data-tour="topbar-guide"
    >
      <BookOpenIcon className="size-5" />
    </Button>
  );
}
