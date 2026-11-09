import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getCategoryUsageCounts, listCategories } from "@/lib/data";
import { getServerI18n } from "@/lib/i18n/server";
import { PageHeader } from "@/components/shared/page-header";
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
      <PageHeader
        eyebrow={t.navCategories}
        title={t.categoriesTitle}
        description={t.categoriesDesc}
        tour="kategori-header"
      />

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
