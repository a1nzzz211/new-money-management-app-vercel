import { createClient } from "@/lib/supabase/server";
import { getProfile, listAllTransactions } from "@/lib/data";
import { getRates } from "@/lib/currency-server";
import { hariIni } from "@/lib/format";
import { getServerI18n } from "@/lib/i18n/server";
import { EXPORT_ROW_LIMIT, parseExportRange } from "@/lib/export";
import { buildTransactionsXlsx } from "@/lib/export-xlsx";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { locale, t } = await getServerI18n();
  const { searchParams } = new URL(request.url);
  const parsed = parseExportRange(searchParams, locale);

  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json(
      { error: t.sessionMissing },
      { status: 401 },
    );
  }

  const rate = await consumeRateLimit(supabase, "export", 20, 60 * 60);
  if (!rate.ok) {
    return Response.json(
      { error: t.exportRateLimited },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfter) },
      },
    );
  }

  let result: Awaited<ReturnType<typeof listAllTransactions>>;
  try {
    result = await listAllTransactions(
      supabase,
      { userId: user.id, ...parsed.filters },
      EXPORT_ROW_LIMIT,
    );
  } catch {
    return Response.json(
      { error: t.exportFailed },
      { status: 500 },
    );
  }

  if (result.truncated) {
    return Response.json(
      {
        error: `${t.exportLimitBefore} ${EXPORT_ROW_LIMIT.toLocaleString(
          locale === "en" ? "en-US" : "id-ID",
        )} ${t.exportLimitAfter}`,
      },
      { status: 400 },
    );
  }

  const rows = result.rows;

  let buffer: Buffer;
  try {
    const [profile, rates] = await Promise.all([
      getProfile(supabase, user.id),
      getRates(),
    ]);

    buffer = await buildTransactionsXlsx(rows, {
      currency: profile?.currency ?? "IDR",
      rates,
      locale,
    });
  } catch {
    return Response.json(
      { error: t.exportXlsxFailed },
      { status: 500 },
    );
  }

  const filename = `${locale === "en" ? "transactions" : "transaksi"}-${hariIni()}.xlsx`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
