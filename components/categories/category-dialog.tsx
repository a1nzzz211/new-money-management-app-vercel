"use client";
import { GuardedDialog as Dialog } from "@/components/ui/guarded-dialog";

import * as React from "react";
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCategory, updateCategory } from "@/lib/actions/categories";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  categoryKindDescription,
  categoryKindLabel,
  CATEGORY_KIND_ORDER,
} from "@/lib/category-labels";
import { useI18n } from "@/components/providers/i18n-provider";
import type { Category, CategoryKind } from "@/lib/types";
import { CATEGORY_COLORS } from "@/lib/validation";
import { SubmitButton } from "@/components/ui/submit-button";
import { useRequestId, useSubmitGuard } from "@/lib/hooks/use-submit-guard";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { toastError } from "@/components/providers/localized-toast";

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: Category | null;
  defaultKind?: CategoryKind;
}

interface FormContentProps {
  initialData?: Category | null;
  defaultKind: CategoryKind;
  onClose: () => void;
}

function CategoryFormContent({
  initialData,
  defaultKind,
  onClose,
}: FormContentProps) {
  const { locale, t } = useI18n();
  const isEditing = Boolean(initialData);
  const isDefault = initialData?.is_default ?? false;

  const [name, setName] = React.useState(initialData?.name ?? "");
  const [kind, setKind] = React.useState<CategoryKind>(
    initialData?.kind ?? defaultKind,
  );
  const [color, setColor] = React.useState(
    initialData?.color ?? CATEGORY_COLORS[0],
  );
  const { isPending, run } = useSubmitGuard();
  const requestId = useRequestId();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error(t.categoryNameRequired);
      return;
    }

    if (!isEditing && kind === "savings") {
      toast.error(t.savingsCategoryFromSavingsPage);
      return;
    }

    run(async () => {
      const payload = {
        name: trimmedName,
        kind,
        color,
        requestId: requestId.get(),
      };
      const res =
        isEditing && initialData
          ? await updateCategory(initialData.id, payload)
          : await createCategory(payload);

      if (!res.ok) {
        toastError(res.error);
        return;
      }

      requestId.reset();
      toast.success(
        isEditing ? t.categoryUpdated : t.categoryCreated,
      );
      onClose();
    });
  };

  const kindOptions = CATEGORY_KIND_ORDER.filter(
    (option) => option !== "savings" || option === kind,
  );

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-1">
      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="category-name"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.categoryName}
        </Label>
        <Input
          id="category-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t.categoryNamePlaceholder}
          maxLength={50}
          required
          disabled={isPending || isDefault}
          autoFocus={!isEditing}
        />
        {isDefault && (
          <p className="text-xs text-muted-foreground">
            {t.categoryDefaultHint}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="category-kind"
          className="text-xs font-medium text-muted-foreground"
        >
          {t.categoryKind}
        </Label>
        <Select
          items={kindOptions.map((option) => ({
            value: option,
            label: categoryKindLabel(option, locale),
          }))}
          value={kind}
          onValueChange={(next) => setKind((next as CategoryKind) ?? "expense")}
          disabled={isPending || isEditing}
        >
          <SelectTrigger id="category-kind" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} side="bottom">
            {kindOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {categoryKindLabel(option, locale)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {isEditing
            ? t.categoryKindLocked
            : categoryKindDescription(kind, locale)}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-xs font-medium text-muted-foreground">
          {t.categoryColor}
        </Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`${t.chooseColor} ${option}`}
              aria-pressed={color === option}
              disabled={isPending}
              onClick={() => setColor(option)}
              className={cn(
                "size-7 rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
                color === option && "ring-2 ring-ring",
              )}
              style={{ backgroundColor: option }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2.5">
        <span
          className="size-3 shrink-0 rounded-full"
          style={{ backgroundColor: color }}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {name.trim() || t.categoryPreview}
          </p>
          <p className="text-xs text-muted-foreground">
            {categoryKindLabel(kind, locale)}
          </p>
        </div>
      </div>

      <DialogFooter className="mt-2">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={onClose}
        >
          {t.cancel}
        </Button>
        <SubmitButton pending={isPending} pendingText={t.saving}>
          {isEditing ? t.saveChanges : t.saveCategory}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}

export function CategoryDialog({
  open,
  onOpenChange,
  initialData,
  defaultKind = "expense",
}: CategoryDialogProps) {
  const { t } = useI18n();
  const isEditing = Boolean(initialData);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? t.editCategory : t.addCategory}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? t.categoryEditDesc
              : t.addCategoryHint}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <CategoryFormContent
            key={initialData?.id ?? `new-${defaultKind}`}
            initialData={initialData}
            defaultKind={defaultKind}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
