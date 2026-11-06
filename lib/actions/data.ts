"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireUser, revalidateFinance } from "@/lib/actions/helpers";
import { consumeRateLimit } from "@/lib/rate-limit";
import { pruneDataSchema, type ActionResult } from "@/lib/validation";

const CHALLENGE_COOKIE = "prune-data-challenge";
const CHALLENGE_TTL_SECONDS = 5 * 60;
const CHALLENGE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CHALLENGE_LENGTH = 6;

type Challenge = {
  code: string;
  userId: string;
  expiresAt: number;
};

export type PruneChallengeResult =
  | { ok: true; code: string; expiresIn: number }
  | { ok: false; error: string };

function createCode(): string {
  const bytes = globalThis.crypto.getRandomValues(
    new Uint8Array(CHALLENGE_LENGTH),
  );

  return Array.from(
    bytes,
    (byte) => CHALLENGE_ALPHABET[byte % CHALLENGE_ALPHABET.length],
  ).join("");
}

function challengeCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CHALLENGE_TTL_SECONDS,
  };
}

/** Create a short-lived code that the user must type before deleting data. */
export async function createPruneChallenge(): Promise<PruneChallengeResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rate = await consumeRateLimit(supabase, "prune-challenge", 10, 60 * 60);
  if (!rate.ok) {
    return { ok: false, error: "Terlalu banyak permintaan. Coba lagi nanti." };
  }

  const code = createCode();
  const store = await cookies();
  store.set(
    CHALLENGE_COOKIE,
    JSON.stringify({
      code,
      userId: user.id,
      expiresAt: Date.now() + CHALLENGE_TTL_SECONDS * 1000,
    } satisfies Challenge),
    challengeCookieOptions(),
  );

  return { ok: true, code, expiresIn: CHALLENGE_TTL_SECONDS };
}

/** Delete every financial row owned by the caller, but keep the profile. */
export async function pruneFinancialData(values: {
  challenge: string;
}): Promise<ActionResult> {
  const parsed = pruneDataSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Kode konfirmasi tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rate = await consumeRateLimit(supabase, "prune-data", 3, 60 * 60);
  if (!rate.ok) {
    return { ok: false, error: "Terlalu banyak percobaan. Coba lagi nanti." };
  }

  const store = await cookies();
  const raw = store.get(CHALLENGE_COOKIE)?.value;

  if (!raw) {
    return {
      ok: false,
      error: "Kode konfirmasi sudah kedaluwarsa. Buat kode baru.",
    };
  }

  let challenge: Challenge | null = null;
  try {
    challenge = JSON.parse(raw) as Challenge;
  } catch {
    challenge = null;
  }

  if (
    !challenge ||
    challenge.userId !== user.id ||
    challenge.expiresAt < Date.now()
  ) {
    store.delete(CHALLENGE_COOKIE);
    return {
      ok: false,
      error: "Kode konfirmasi sudah kedaluwarsa. Buat kode baru.",
    };
  }

  const typed = parsed.data.challenge.replace(/\s+/g, "").toUpperCase();
  if (typed !== challenge.code) {
    return { ok: false, error: "Kode konfirmasi salah." };
  }

  const { error } = await supabase.rpc("prune_financial_data");
  if (error) {
    return {
      ok: false,
      error: "Gagal menghapus data keuangan. Coba lagi.",
    };
  }

  store.delete(CHALLENGE_COOKIE);

  revalidateFinance(
    "transactions",
    "budgets",
    "goals",
    "debts",
    "savings",
    "incomes",
  );
  revalidatePath("/pengaturan");

  return { ok: true };
}
