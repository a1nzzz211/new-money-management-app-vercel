"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2Icon, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/providers/i18n-provider";

interface ExportDownloadButtonProps {
  href: string;
  label: string;
  icon: LucideIcon;
  fallbackFilename: string;
  disabled?: boolean;
}

function filenameFromResponse(response: Response): string | null {
  const disposition = response.headers.get("Content-Disposition") ?? "";
  const match = /filename="?([^"\\]+)"?/i.exec(disposition);
  return match?.[1] ?? null;
}

/**
 * Export requests are fetched so a 400 (range too large) or 429 (rate limit)
 * can show a toast instead of downloading a JSON error file.
 */
export function ExportDownloadButton({
  href,
  label,
  icon: Icon,
  fallbackFilename,
  disabled,
}: ExportDownloadButtonProps) {
  const { t } = useI18n();
  const [isDownloading, setIsDownloading] = useState(false);

  async function handleDownload() {
    if (isDownloading) return;
    setIsDownloading(true);

    try {
      const response = await fetch(href);

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        toast.error(body?.error ?? t.exportFailedGeneric);
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filenameFromResponse(response) ?? fallbackFilename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error(t.downloadFailed);
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="gap-1.5"
      disabled={disabled || isDownloading}
      onClick={handleDownload}
    >
      {isDownloading ? (
        <Loader2Icon className="size-4 animate-spin" />
      ) : (
        <Icon className="size-4" />
      )}
      {label}
    </Button>
  );
}
