import Link from "next/link";
import { getServerI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";

export default async function NotFound() {
  const { t } = await getServerI18n();

  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-brand">
        404
      </p>
      <h1 className="text-2xl font-semibold tracking-tight">
        {t.notFoundTitle}
      </h1>
      <p className="max-w-sm text-sm text-muted-foreground">{t.notFoundDesc}</p>
      <Link href="/" className={buttonVariants({ size: "sm" })}>
        {t.backToDashboard}
      </Link>
    </main>
  );
}
