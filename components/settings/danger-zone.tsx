"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DeleteAccountDialog } from "@/components/settings/delete-account-dialog";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";
import { Trash2Icon } from "lucide-react";

export function DangerZone({
  email,
  locale,
}: {
  email: string;
  locale: AppLocale;
}) {
  const t = getDictionary(locale);
  const [open, setOpen] = React.useState(false);

  return (
    <Card className="relative overflow-hidden border-negative/30">
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-negative" />
      <CardHeader>
        <CardTitle className="text-negative">{t.dangerZone}</CardTitle>
        <CardDescription>{t.dangerZoneDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-foreground">
              {t.deleteAccount}
            </p>
            <p className="text-xs text-muted-foreground">
              {t.deleteAccountDesc}
            </p>
          </div>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="gap-1.5 self-start sm:self-auto"
            onClick={() => setOpen(true)}
          >
            <Trash2Icon className="size-4" />
            {t.deleteAccount}
          </Button>
        </div>
      </CardContent>

      <DeleteAccountDialog
        open={open}
        onOpenChange={setOpen}
        email={email}
        locale={locale}
      />
    </Card>
  );
}
