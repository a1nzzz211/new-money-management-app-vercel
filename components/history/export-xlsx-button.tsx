"use client";

import { FileSpreadsheetIcon } from "lucide-react";
import { ExportDownloadButton } from "@/components/history/export-download-button";
import { useI18n } from "@/components/providers/i18n-provider";
import type { TransactionType } from "@/lib/types";

interface ExportXlsxButtonProps {
  from?: string;
  to?: string;
  type?: TransactionType;
  categoryId?: string;
  search?: string;
  disabled?: boolean;
}

export function ExportXlsxButton({
  from,
  to,
  type,
  categoryId,
  search,
  disabled,
}: ExportXlsxButtonProps) {
  const { t } = useI18n();
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (type) params.set("type", type);
  if (categoryId) params.set("categoryId", categoryId);
  if (search) params.set("search", search);

  const query = params.toString();
  const href = `/api/export/xlsx${query ? `?${query}` : ""}`;

  return (
    <ExportDownloadButton
      href={href}
      label={t.exportXlsx}
      icon={FileSpreadsheetIcon}
      fallbackFilename="transaksi.xlsx"
      disabled={disabled}
    />
  );
}
