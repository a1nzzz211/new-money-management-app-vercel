"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon } from "lucide-react";
import { toastError } from "@/components/providers/localized-toast";
import { useCurrency } from "@/components/providers/currency-provider";
import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/actions/notifications";
import { debtDueLabel } from "@/lib/analytics";
import { hariIni, tanggalPendekWaktu } from "@/lib/format";
import type { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NotificationBellProps {
  notifications: Notification[];
  unreadCount: number;
}

export function NotificationBell({
  notifications,
  unreadCount,
}: NotificationBellProps) {
  const { locale, t } = useI18n();
  const { format } = useCurrency();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();
  const today = hariIni();

  const markAll = () => {
    startTransition(async () => {
      const result = await markAllNotificationsRead();
      if (!result.ok) {
        toastError(result.error);
        return;
      }
      router.refresh();
    });
  };

  const markOne = (notification: Notification) => {
    if (notification.read_at) return;
    startTransition(async () => {
      const result = await markNotificationRead(notification.id);
      if (!result.ok) {
        toastError(result.error);
        return;
      }
      router.refresh();
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="relative"
            aria-label={t.notifOpen}
            title={t.notifications}
          />
        }
      >
        <BellIcon className="size-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </PopoverTrigger>

      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <p className="text-sm font-semibold text-foreground">
            {t.notifications}
          </p>
          {unreadCount > 0 ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={markAll}
              disabled={isPending}
            >
              {t.notifMarkAllRead}
            </Button>
          ) : null}
        </div>

        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">
              {t.notificationsEmpty}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.notificationsEmptyDesc}
            </p>
          </div>
        ) : (
          <ul className="max-h-80 overflow-y-auto">
            {notifications.map((notification) => {
              const first = notification.payload?.debts?.[0];
              if (!first) return null;
              const dueLabel = debtDueLabel(
                { status: "unpaid", due_date: first.due_date },
                today,
                locale,
              );

              return (
                <li key={notification.id}>
                  <Link
                    href="/hutang"
                    onClick={() => {
                      markOne(notification);
                      setOpen(false);
                    }}
                    className="flex gap-2.5 px-3 py-2.5 transition-colors hover:bg-muted/60"
                  >
                    <span
                      className={cn(
                        "mt-1.5 size-2 shrink-0 rounded-full",
                        notification.read_at ? "bg-transparent" : "bg-primary",
                      )}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {t.notifDebtTitle}
                        </span>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {tanggalPendekWaktu(
                            notification.created_at,
                            locale,
                          )}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {first.counterparty} · {format(first.amount)}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {notification.payload.count > 1
                          ? `${notification.payload.count} ${t.notifDebtCountSuffix} · ${dueLabel}`
                          : dueLabel}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <p className="border-t px-3 py-2 text-[11px] leading-snug text-muted-foreground">
          {t.notifInAppHint}
        </p>
      </PopoverContent>
    </Popover>
  );
}
