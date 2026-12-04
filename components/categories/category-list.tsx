"use client";

import * as React from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { DeleteCategoryDialog } from "@/components/categories/delete-category-dialog";
import {
  categoryDisplayName,
  categoryKindLabel,
  CATEGORY_KIND_ORDER,
} from "@/lib/category-labels";
import { useI18n } from "@/components/providers/i18n-provider";
import type { AppLocale, Category, CategoryKind } from "@/lib/types";
import {
  PencilIcon,
  PlusIcon,
  ShieldCheckIcon,
  TagIcon,
  Trash2Icon,
} from "lucide-react";

interface CategoryListProps {
  categories: Category[];
  usageCounts: Record<string, number>;
  scheduleCounts: Record<string, number>;
  locale: AppLocale;
}

export function CategoryList({
  categories,
  usageCounts,
  scheduleCounts,
  locale,
}: CategoryListProps) {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [addKind, setAddKind] = React.useState<CategoryKind>("expense");
  const [editingCategory, setEditingCategory] =
    React.useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] =
    React.useState<Category | null>(null);

  const grouped = React.useMemo(() => {
    return CATEGORY_KIND_ORDER.map((kind) => ({
      kind,
      items: categories.filter((category) => category.kind === kind),
    }));
  }, [categories]);

  const openAdd = (kind: CategoryKind) => {
    setEditingCategory(null);
    setAddKind(kind);
    setDialogOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditingCategory(category);
    setAddKind(category.kind);
    setDialogOpen(true);
  };

  return (
    <>
      <div className="flex flex-col gap-6" data-tour="kategori-groups">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            <span className="font-semibold text-foreground">
              {categories.length}
            </span>{" "}
            {t.categoriesAvailable}
          </p>
          <Button
            onClick={() => openAdd("expense")}
            size="sm"
            className="gap-1.5 self-start sm:self-auto"
            data-tour="kategori-add"
          >
            <PlusIcon className="size-4" />
            {t.addCategory}
          </Button>
        </div>

        {grouped.map(({ kind, items }) => (
          <section key={kind} className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {categoryKindLabel(kind, locale)}
                </h2>
                {kind === "savings" && (
                  <p className="text-xs text-muted-foreground">
                    {t.savingsCategoryAuto}
                  </p>
                )}
              </div>
              <Badge variant="secondary" className="shrink-0 text-xs">
                {items.length} {items.length === 1 ? t.categoryCountOne : t.categoryCount}
              </Badge>
            </div>

            <div className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 p-6 text-center">
                  <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <TagIcon className="size-5" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {t.noCategories}
                  </p>
                  <p className="max-w-sm text-xs text-muted-foreground">
                    {t.addCategoryHint}
                  </p>
                  <Button
                    onClick={() => {
                      if (kind === "savings") return;
                      openAdd(kind);
                    }}
                    size="sm"
                    variant="outline"
                    disabled={kind === "savings"}
                    className="mt-1 gap-1.5"
                  >
                    <PlusIcon className="size-4" />
                    {kind === "savings" ? t.manageInSavings : t.addCategory}
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {items.map((category) => {
                    const usage = usageCounts[category.id] ?? 0;

                    return (
                      <li
                        key={category.id}
                        className="flex items-center justify-between gap-3 p-3 transition-colors hover:bg-muted/30"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="size-3 shrink-0 rounded-full"
                            style={{ backgroundColor: category.color }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm font-medium text-foreground">
                                {categoryDisplayName(category.name, locale)}
                              </p>
                              {category.is_default && (
                                <Badge
                                  variant="secondary"
                                  className="gap-1 border-transparent bg-muted text-xs text-muted-foreground"
                                >
                                  <ShieldCheckIcon className="size-3" />
                                  {t.defaultBadge}
                                </Badge>
                              )}
                            </div>
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                              {usage} {t.usageCountSuffix}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1" data-tour="kategori-row-actions">
                          {kind === "savings" ? (
                            <Link
                              href="/tabungan"
                              className="text-xs font-medium text-brand hover:underline"
                            >
                              {t.manage}
                            </Link>
                          ) : (
                            <>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => openEdit(category)}
                                title={t.editCategory}
                                className="text-muted-foreground hover:text-foreground"
                              >
                                <PencilIcon className="size-3.5" />
                                <span className="sr-only">{t.editCategory}</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => setDeletingCategory(category)}
                                disabled={category.is_default}
                                title={
                                  category.is_default
                                    ? t.defaultCannotDelete
                                    : t.deleteCategory
                                }
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2Icon className="size-3.5" />
                                <span className="sr-only">{t.deleteCategory}</span>
                              </Button>
                            </>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>

      <CategoryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingCategory}
        defaultKind={addKind}
      />

      <DeleteCategoryDialog
        open={Boolean(deletingCategory)}
        onOpenChange={(open) => {
          if (!open) setDeletingCategory(null);
        }}
        category={deletingCategory}
        usageCount={
          deletingCategory ? (usageCounts[deletingCategory.id] ?? 0) : 0
        }
        scheduleCount={
          deletingCategory ? (scheduleCounts[deletingCategory.id] ?? 0) : 0
        }
      />
    </>
  );
}
