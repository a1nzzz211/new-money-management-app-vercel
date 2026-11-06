"use client";

import { FileSpreadsheetIcon } from "lucide-react";
import { ExportDownloadButton } from "@/components/history/export-download-button";

interface ExportXlsxButtonProps {
  from?: string;
  to?: string;
  disabled?: boolean;
}

export function ExportXlsxButton({ from, to, disabled }: ExportXlsxButtonProps) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const query = params.toString();
  const href = `/api/export/xlsx${query ? `?${query}` : ""}`;

  return (
    <ExportDownloadButton
      href={href}
      label="Ekspor XLSX"
      icon={FileSpreadsheetIcon}
      fallbackFilename="transaksi.xlsx"
      disabled={disabled}
    />
  );
}
