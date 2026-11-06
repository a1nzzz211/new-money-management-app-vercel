"use client";

import { DownloadIcon } from "lucide-react";
import { ExportDownloadButton } from "@/components/history/export-download-button";
import { useI18n } from "@/components/providers/i18n-provider";

interface ExportCsvButtonProps {
  from?: string;
  to?: string;
  disabled?: boolean;
}

export function ExportCsvButton({ from, to, disabled }: ExportCsvButtonProps) {
  const { t } = useI18n();
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);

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
