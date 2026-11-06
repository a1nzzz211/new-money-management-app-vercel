import { createClient } from "@/lib/supabase/server";
import { getProfile, listAllTransactions } from "@/lib/data";
import { getRates } from "@/lib/currency-server";
import { hariIni } from "@/lib/format";
import {
  EXPORT_ROW_LIMIT,
  parseExportRange,
  transactionsToCsv,
} from "@/lib/export";
import { consumeRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = parseExportRange(searchParams);

  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return Response.json(
      { error: "Sesi tidak ditemukan, silakan masuk kembali" },
      { status: 401 },
    );
  }

  const rate = await consumeRateLimit(supabase, "export", 20, 60 * 60);
  if (!rate.ok) {
    return Response.json(
      { error: "Terlalu banyak ekspor. Coba lagi nanti." },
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
      { userId: user.id, ...parsed.range },
      EXPORT_ROW_LIMIT,
    );
  } catch {
    return Response.json(
      { error: "Gagal mengekspor data transaksi, silakan coba lagi" },
      { status: 500 },
    );
  }

  if (result.truncated) {
    return Response.json(
      {
        error: `Ekspor dibatasi ${EXPORT_ROW_LIMIT.toLocaleString(
          "id-ID",
        )} transaksi. Persempit rentang tanggal lalu coba lagi.`,
      },
      { status: 400 },
    );
  }

  const rows = result.rows;

  const [profile, rates] = await Promise.all([
    getProfile(supabase, user.id),
    getRates(),
  ]);
  const currency = profile?.currency ?? "IDR";

  const csv = transactionsToCsv(rows, { currency, rates });
  const filename = `transaksi-${hariIni()}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
