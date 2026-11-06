import { createClient } from "@/lib/supabase/server";
import { getProfile, listAllTransactions } from "@/lib/data";
import { getRates } from "@/lib/currency-server";
import { hariIni } from "@/lib/format";
import { EXPORT_ROW_LIMIT, parseExportRange } from "@/lib/export";
import { buildTransactionsXlsx } from "@/lib/export-xlsx";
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

  let buffer: Buffer;
  try {
    const [profile, rates] = await Promise.all([
      getProfile(supabase, user.id),
      getRates(),
    ]);

    buffer = await buildTransactionsXlsx(rows, {
      currency: profile?.currency ?? "IDR",
      rates,
    });
  } catch {
    return Response.json(
      { error: "Gagal membuat file XLSX, silakan coba lagi" },
      { status: 500 },
    );
  }

  const filename = `transaksi-${hariIni()}.xlsx`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
