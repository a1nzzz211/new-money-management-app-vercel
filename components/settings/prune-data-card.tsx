"use client";

import * as React from "react";
import { Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PruneDataDialog } from "@/components/settings/prune-data-dialog";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { AppLocale } from "@/lib/types";

export function PruneDataCard({ locale }: { locale: AppLocale }) {
  const t = getDictionary(locale);
  const [open, setOpen] = React.useState(false);

  return (
    <Card className="relative overflow-hidden border-negative/30">
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-negative" />
      <CardHeader>
        <CardTitle className="text-negative">{t.pruneData}</CardTitle>
        <CardDescription>{t.pruneDataDesc}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">{t.pruneKeepNote}</p>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="gap-1.5 self-start sm:self-auto"
            onClick={() => setOpen(true)}
          >
            <Trash2Icon className="size-4" />
            {t.pruneDataButton}
          </Button>
        </div>
      </CardContent>

      <PruneDataDialog open={open} onOpenChange={setOpen} locale={locale} />
    </Card>
  );
}
