"use client";

import { DownloadIcon } from "lucide-react";
import { ExportDownloadButton } from "@/components/history/export-download-button";
import { useI18n } from "@/components/providers/i18n-provider";
import type { TransactionType } from "@/lib/types";

interface ExportCsvButtonProps {
  from?: string;
  to?: string;
  type?: TransactionType;
  categoryId?: string;
  search?: string;
  disabled?: boolean;
}

export function ExportCsvButton({
  from,
  to,
  type,
  categoryId,
  search,
  disabled,
}: ExportCsvButtonProps) {
  const { t } = useI18n();
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (type) params.set("type", type);
  if (categoryId) params.set("categoryId", categoryId);
  if (search) params.set("search", search);

  const query = params.toString();
  const href = `/api/export${query ? `?${query}` : ""}`;

  return (
    <ExportDownloadButton
      href={href}
      label={t.exportCsv}
      icon={DownloadIcon}
      fallbackFilename="transaksi.csv"
      disabled={disabled}
    />
  );
}
