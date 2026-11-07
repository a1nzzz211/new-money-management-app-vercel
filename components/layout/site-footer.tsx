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

export function SiteFooter({
  className,
  variant = "site",
}: {
  className?: string;
  variant?: "site" | "app";
}) {
  const year = new Date().getFullYear();
  const { t } = useI18n();
  const isApp = variant === "app";

  return (
    <footer
      data-watermark={SITE_OWNER_USERNAME}
      className={cn(
        "border-t text-xs text-muted-foreground",
        isApp ? "py-4" : "py-5 text-center",
        className,
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between",
          isApp
            ? "px-4 text-center sm:px-6 sm:text-left lg:px-8"
            : "mx-auto max-w-5xl items-center px-6",
        )}
      >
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
