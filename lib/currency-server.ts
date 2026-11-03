import "server-only";
import { unstable_cache } from "next/cache";
import {
  CURRENCIES,
  FALLBACK_RATES,
  type Rates,
} from "@/lib/currency";

const RATES_URL = "https://open.er-api.com/v6/latest/IDR";
const RATES_REVALIDATE_SECONDS = 60 * 60 * 6;

function isValidRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

async function fetchRates(): Promise<Rates> {
  try {
    const response = await fetch(RATES_URL, {
      signal: AbortSignal.timeout(5_000),
      cache: "no-store",
    });

    if (!response.ok) return FALLBACK_RATES;

    const payload = (await response.json()) as {
      result?: string;
      rates?: Record<string, unknown>;
      time_last_update_utc?: string;
    };

    if (payload.result !== "success" || !payload.rates) {
      return FALLBACK_RATES;
    }

    const idrPerUnit = { ...FALLBACK_RATES.idrPerUnit };

    for (const meta of CURRENCIES) {
      if (meta.code === "IDR") continue;
      const perIdr = payload.rates[meta.code];
      if (isValidRate(perIdr)) {
        idrPerUnit[meta.code] = 1 / perIdr;
      }
    }

    const asOf = payload.time_last_update_utc
      ? new Date(payload.time_last_update_utc).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10);

    return { idrPerUnit, asOf, source: "live" };
  } catch {
    return FALLBACK_RATES;
  }
}

/** Server-only, cached (6h) exchange rates with a checked-in fallback. */
export const getRates = unstable_cache(fetchRates, ["currency-rates"], {
  revalidate: RATES_REVALIDATE_SECONDS,
});
