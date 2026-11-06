// Watermark: © 2026 a1nzzz211 — https://github.com/a1nzzz211
"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  SITE_NAME,
  SITE_OWNER_URL,
  SITE_OWNER_USERNAME,
} from "@/lib/site";
import { useI18n } from "@/components/providers/i18n-provider";

export function SiteFooter({ className }: { className?: string }) {
  const year = new Date().getFullYear();
  const { t } = useI18n();

  return (
    <footer
      data-watermark={SITE_OWNER_USERNAME}
      className={cn(
        "border-t py-5 text-center text-xs text-muted-foreground",
        className,
      )}
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-1.5 px-6 sm:flex-row">
        <p>
          &copy; {year} {SITE_NAME}. {t.copyright}
        </p>
        <p>
          {t.copyrightLabel}{" "}
          <Link
            href={SITE_OWNER_URL}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground hover:underline"
          >
            @{SITE_OWNER_USERNAME}
          </Link>
        </p>
      </div>
    </footer>
  );
}
