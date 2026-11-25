"use client";

import { useI18n } from "@/components/providers/i18n-provider";
import { categoryDisplayName } from "@/lib/category-labels";

/** Display a seeded category name in the active locale. */
export function CategoryName({ name }: { name: string }) {
  const { locale } = useI18n();
  return <>{categoryDisplayName(name, locale)}</>;
}
