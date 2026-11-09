"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { PageLoading } from "@/components/shared/page-loading";

export default function TransaksiLoading() {
  const { t } = useI18n();
  return <PageLoading label={t.loadingTransactions} variant="table" />;
}
