"use client";

import { Button } from "@/components/ui/button";
import { useGuide } from "@/components/onboarding/guide-context";
import { BookOpenIcon } from "lucide-react";

export function GuideHelpButton() {
  const { openGuide } = useGuide();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={() => openGuide()}
      aria-label="Buka panduan"
      title="Buka panduan"
      data-tour="topbar-guide"
    >
      <BookOpenIcon className="size-5" />
    </Button>
  );
}
