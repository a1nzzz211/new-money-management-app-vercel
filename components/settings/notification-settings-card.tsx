"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { BellRingIcon } from "lucide-react";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { useI18n } from "@/components/providers/i18n-provider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { updateNotificationPreferences } from "@/lib/actions/notifications";

const LEAD_DAY_OPTIONS = [0, 1, 2, 3, 5, 7, 14];

interface NotificationSettingsCardProps {
  initialDebtReminders: boolean;
  initialLeadDays: number;
}

export function NotificationSettingsCard({
  initialDebtReminders,
  initialLeadDays,
}: NotificationSettingsCardProps) {
  const { t } = useI18n();
  const router = useRouter();
  const [debtReminders, setDebtReminders] = React.useState(
    initialDebtReminders,
  );
  const [leadDays, setLeadDays] = React.useState(String(initialLeadDays));
  const [isPending, startTransition] = React.useTransition();

  const save = (
    nextReminders: boolean,
    nextLeadDays: string,
    onError?: () => void,
  ) => {
    startTransition(async () => {
      const result = await updateNotificationPreferences({
        debtReminders: nextReminders,
        debtLeadDays: Number(nextLeadDays),
      });

      if (!result.ok) {
        onError?.();
        toastError(result.error);
        return;
      }

      toast.success(t.notifPrefsSaved);
      router.refresh();
    });
  };

  const toggleReminders = (next: boolean) => {
    const previous = debtReminders;
    setDebtReminders(next);
    save(next, leadDays, () => setDebtReminders(previous));
  };

  const changeLeadDays = (next: string | null) => {
    const previous = leadDays;
    const value = next ?? "3";
    setLeadDays(value);
    save(debtReminders, value, () => setLeadDays(previous));
  };

  const leadItems = LEAD_DAY_OPTIONS.map((days) => ({
    value: String(days),
    label:
      days === 0 ? t.notifOnDueDay : `${days} ${t.notifDaysBefore}`,
  }));

  return (
    <Card className="relative overflow-hidden">
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-info" />
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BellRingIcon className="size-4 text-info" />
          {t.notifSettingsTitle}
        </CardTitle>
        <CardDescription>{t.notifSettingsDesc}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground">
              {t.notifDebtToggle}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.notifDebtToggleDesc}
            </p>
          </div>
          <Switch
            checked={debtReminders}
            onCheckedChange={toggleReminders}
            disabled={isPending}
            aria-label={t.notifDebtToggle}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="notification-lead-days"
            className="text-xs font-medium text-muted-foreground"
          >
            {t.notifLeadDays}
          </Label>
          <Select
            items={leadItems}
            value={leadDays}
            onValueChange={changeLeadDays}
            disabled={isPending || !debtReminders}
          >
            <SelectTrigger id="notification-lead-days" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} side="bottom">
              {leadItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-xs leading-snug text-muted-foreground">
          {t.notifInAppHint}
        </p>
      </CardContent>
    </Card>
  );
}
