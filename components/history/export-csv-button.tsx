"use client";

import { DownloadIcon } from "lucide-react";
import { ExportDownloadButton } from "@/components/history/export-download-button";

interface ExportCsvButtonProps {
  from?: string;
  to?: string;
  disabled?: boolean;
}

export function ExportCsvButton({ from, to, disabled }: ExportCsvButtonProps) {
  const params = new URLSearchParams();
  if (from) params.set("from", from);
  if (to) params.set("to", to);

  const query = params.toString();
  const href = `/api/export${query ? `?${query}` : ""}`;

  return (
    <ExportDownloadButton
      href={href}
      label="Ekspor CSV"
      icon={DownloadIcon}
      fallbackFilename="transaksi.csv"
      disabled={disabled}
    />
  );
}
