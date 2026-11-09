"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { PageError } from "@/components/shared/page-error";

export default function PengaturanError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();
  return <PageError pageLabel={t.settingsTitle} onRetry={reset} />;
}
