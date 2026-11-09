"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { PageLoading } from "@/components/shared/page-loading";

export default function DashboardSectionLoading() {
  const { t } = useI18n();
  return <PageLoading label={t.loadingPage} variant="cards" />;
}
