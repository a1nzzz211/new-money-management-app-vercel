"use client";

import { DownloadIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ExportDownloadButton } from "@/components/history/export-download-button";
import { useI18n } from "@/components/providers/i18n-provider";

export function DataExportCard() {
  const { t } = useI18n();

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.dataDownloadTitle}</CardTitle>
        <CardDescription>{t.dataDownloadDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        <ExportDownloadButton
          href="/api/export/data"
          label={t.dataDownloadTitle}
          icon={DownloadIcon}
          fallbackFilename="ainzz-planner-data.json"
        />
      </CardContent>
    </Card>
  );
}
