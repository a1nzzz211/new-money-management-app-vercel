"use client";

import * as React from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CategoryName } from "@/components/shared/category-name";
import { deleteCategory } from "@/lib/actions/categories";
import {
  CATEGORY_FALLBACK_NAMES,
  categoryKindLabel,
} from "@/lib/category-labels";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Category } from "@/lib/types";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";
import { Loader2Icon, Trash2Icon } from "lucide-react";

interface DeleteCategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category: Category | null;
  usageCount: number;
  scheduleCount: number;
}

export function DeleteCategoryDialog({
  open,
  onOpenChange,
  category,
  usageCount,
  scheduleCount,
}: DeleteCategoryDialogProps) {
  const { locale, t } = useI18n();
  const [isPending, startTransition] = React.useTransition();

  if (!category) return null;

  const fallbackName = CATEGORY_FALLBACK_NAMES[category.kind];

  const handleDelete = () => {
    startTransition(async () => {
      const res = await deleteCategory(category.id);
      if (!res.ok) {
        toastError(res.error);
        return;
      }

      toast.success(t.categoryDeleted);
      onOpenChange(false);
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next && isPending) return; onOpenChange(next); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="mb-1 flex size-10 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Trash2Icon className="size-5" />
          </div>
          <AlertDialogTitle>{t.deleteCategoryTitle}</AlertDialogTitle>
          <AlertDialogDescription>
            {t.deleteCategoryDesc}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1 rounded-lg border bg-muted/30 p-3 text-xs">
          <div className="flex justify-between font-medium text-foreground">
            <span className="flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              <CategoryName name={category.name} />
            </span>
            <span>{categoryKindLabel(category.kind, locale)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{t.categoryUsedOn}</span>
            <span>{usageCount} {t.usageCountSuffix}</span>
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-muted-foreground">
          {usageCount > 0 ? (
            <p>
              {usageCount} {t.categoryReassign}{" "}
              <span className="font-semibold text-foreground">
                {fallbackName}
              </span>
              .
            </p>
          ) : (
            <p>{t.categoryNoTransactions}</p>
          )}
          {scheduleCount > 0 && (
            <p>
              {scheduleCount} {t.categoryScheduleReassign}{" "}
              <span className="font-semibold text-foreground">
                {fallbackName}
              </span>
              .
            </p>
          )}
          {category.kind === "expense" && (
            <p>{t.categoryBudgetsCascade}</p>
          )}
        </div>

        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={handleDelete}
          >
            {isPending && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
            {t.deleteCategory}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
