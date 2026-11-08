import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getCategoryUsageCounts, listCategories } from "@/lib/data";
import { getServerI18n } from "@/lib/i18n/server";
import { CategoryList } from "@/components/categories/category-list";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return {
    title: t.categoriesTitle,
    description: t.categoriesDesc,
  };
}

export default async function KategoriPage() {
  const supabase = await createClient();
  const { locale, t } = await getServerI18n();

  const categories = await listCategories(supabase);
  const usageCounts = await getCategoryUsageCounts(
    supabase,
    categories.map((category) => category.id),
  );

  return (
    <div className="flex flex-col gap-6">
      <div data-tour="kategori-header">
        <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t.categoriesTitle}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.categoriesDesc}
        </p>
      </div>

      <div data-tour="kategori-list">
        <CategoryList
          categories={categories}
          usageCounts={usageCounts}
          locale={locale}
        />
      </div>
    </div>
  );
}
