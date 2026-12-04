"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { actionFailure } from "@/lib/actions/action-error";
import { requireUser } from "@/lib/actions/helpers";
import { enforceRateLimit } from "@/lib/actions/rate-limit";
import { FEATURES, isFeatureEnabled } from "@/lib/features";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  AVATAR_BUCKET,
  detectAvatarMime,
  removeAvatarObject,
} from "@/lib/supabase/storage";
import type {
  AppLocale,
  Currency,
  FeatureEventKind,
  ThemeMode,
} from "@/lib/types";
import {
  AVATAR_MAX_BYTES,
  currencySchema,
  dashboardLayoutSchema,
  featureEventSchema,
  featureToggleSchema,
  localeSchema,
  profileSchema,
  themeSchema,
  type ActionResult,
} from "@/lib/validation";

const PREFERENCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

async function writePreferenceCookies(values: {
  locale?: AppLocale;
  theme?: ThemeMode;
  currency?: Currency;
}): Promise<void> {
  const store = await cookies();

  if (values.locale) {
    store.set("locale", values.locale, {
      path: "/",
      maxAge: PREFERENCE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }

  if (values.theme) {
    store.set("theme", values.theme, {
      path: "/",
      maxAge: PREFERENCE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }

  if (values.currency) {
    store.set("currency", values.currency, {
      path: "/",
      maxAge: PREFERENCE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });
  }
}

export async function updateProfile(values: {
  displayName: string;
}): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data profil tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: parsed.data.displayName })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal menyimpan profil" };
  }

  if (!data) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Saves language and currency only. Theme has its own action (`updateTheme`)
 * so saving another preference can never overwrite a newer theme choice.
 */
export async function updatePreferences(values: {
  locale: AppLocale;
  currency: Currency;
}): Promise<ActionResult> {
  const parsedLocale = localeSchema.safeParse(values.locale);
  if (!parsedLocale.success) {
    return {
      ok: false,
      error: parsedLocale.error.issues[0]?.message ?? "Bahasa tidak valid",
    };
  }

  const parsedCurrency = currencySchema.safeParse(values.currency);
  if (!parsedCurrency.success) {
    return {
      ok: false,
      error: parsedCurrency.error.issues[0]?.message ?? "Mata uang tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({
      locale: parsedLocale.data,
      currency: parsedCurrency.data,
    })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal menyimpan preferensi" };
  }

  if (!data) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  await writePreferenceCookies({
    locale: parsedLocale.data,
    currency: parsedCurrency.data,
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Used by the header menu so changing language does not require a form. */
export async function updateLocale(locale: AppLocale): Promise<ActionResult> {
  const parsed = localeSchema.safeParse(locale);
  if (!parsed.success) {
    return { ok: false, error: "Bahasa tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({ locale: parsed.data })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal menyimpan preferensi bahasa" };
  }

  if (!data) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  await writePreferenceCookies({ locale: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Used by the settings form to persist theme without a full preference save. */
export async function updateTheme(theme: ThemeMode): Promise<ActionResult> {
  const parsed = themeSchema.safeParse(theme);
  if (!parsed.success) {
    return { ok: false, error: "Tema tidak valid" };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({ theme: parsed.data })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return { ok: false, error: "Gagal menyimpan tema" };
  }

  if (!data) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  await writePreferenceCookies({ theme: parsed.data });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function uploadAvatar(
  formData: FormData,
): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rate = await consumeRateLimit(supabase, "avatar-upload", 10, 60 * 60);
  if (!rate.ok) {
    return {
      ok: false,
      error: "Terlalu banyak unggahan foto. Coba lagi nanti.",
    };
  }

  const file = formData.get("avatar");
  if (!file || typeof file === "string") {
    return { ok: false, error: "Pilih foto terlebih dahulu" };
  }

  const upload = file as File;

  if (upload.size > AVATAR_MAX_BYTES) {
    return { ok: false, error: "Ukuran foto maksimal 2 MB" };
  }

  if (upload.size === 0) {
    return { ok: false, error: "File foto kosong" };
  }

  const header = new Uint8Array(await upload.slice(0, 12).arrayBuffer());
  const detectedType = detectAvatarMime(header);

  if (!detectedType) {
    return {
      ok: false,
      error: "File harus berupa gambar JPG, PNG, atau WebP yang valid",
    };
  }

  const { data: current, error: currentError } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (currentError) {
    return { ok: false, error: "Gagal memuat profil" };
  }

  const extension =
    detectedType === "image/jpeg"
      ? "jpg"
      : detectedType === "image/png"
        ? "png"
        : "webp";
  const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, upload, {
      contentType: detectedType,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    return actionFailure("uploadAvatar", uploadError, "Gagal mengunggah foto");
  }

  const { error: updateError } = await supabase
    .from("profiles")
    .update({ avatar_url: path })
    .eq("id", user.id);

  if (updateError) {
    await removeAvatarObject(supabase, path);
    return { ok: false, error: "Gagal menyimpan foto profil" };
  }

  await removeAvatarObject(
    supabase,
    (current as { avatar_url: string | null } | null)?.avatar_url ?? null,
  );

  revalidatePath("/", "layout");
  return { ok: true };
}

// Account deletion is temporarily on hold until the data-retention decision is
// finalized. Keep the implementation commented for a future re-enable.
/*
type AdminClient = ReturnType<typeof createAdminClient>;

// Best-effort cleanup of every stored avatar object for a user. Auth deletion
// cascades database rows, but storage objects are not linked to auth.users.
async function removeUserAvatarObjects(
  admin: AdminClient,
  userId: string,
  storedValue: string | null,
): Promise<void> {
  try {
    const paths = new Set<string>();

    if (storedValue && !isRemoteAvatar(storedValue)) {
      paths.add(storedValue);
    }

    const { data: files } = await admin.storage
      .from(AVATAR_BUCKET)
      .list(userId, { limit: 100 });

    for (const file of files ?? []) {
      paths.add(`${userId}/${file.name}`);
    }

    if (paths.size > 0) {
      await admin.storage.from(AVATAR_BUCKET).remove([...paths]);
    }
  } catch {
    // Storage cleanup must not block account deletion.
  }
}

// Permanently delete the signed-in user's account and every related row.
// The user must type their email, and the UI asks for confirmation twice.
export async function deleteAccount(values: {
  confirmation: string;
}): Promise<ActionResult> {
  const parsed = deleteAccountSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Ketik email akun Anda untuk mengonfirmasi",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const expected = (user.email ?? "HAPUS").trim();
  if (parsed.data.confirmation.toLowerCase() !== expected.toLowerCase()) {
    return { ok: false, error: "Email konfirmasi tidak cocok" };
  }

  let admin: AdminClient;
  try {
    admin = createAdminClient();
  } catch {
    return {
      ok: false,
      error:
        "Penghapusan akun belum dikonfigurasi di server. Hubungi administrator.",
    };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  await removeUserAvatarObjects(
    admin,
    user.id,
    (profile as { avatar_url: string | null } | null)?.avatar_url ?? null,
  );

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    return {
      ok: false,
      error: error.message || "Gagal menghapus akun. Silakan coba lagi.",
    };
  }

  try {
    await supabase.auth.signOut();
  } catch {
    // The auth user is already deleted; stale cookies are handled by proxy.ts.
  }

  revalidatePath("/", "layout");
  redirect("/login?deleted=1");
}
*/

/** Temporary guard while the account-deletion flow is on hold. */
export async function deleteAccount(values?: {
  confirmation: string;
}): Promise<ActionResult> {
  void values;
  return {
    ok: false,
    error: "Fitur hapus akun sedang dinonaktifkan sementara.",
  };
}

export async function removeAvatar(): Promise<ActionResult> {  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: current, error: currentError } = await supabase
    .from("profiles")
    .select("avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (currentError) {
    return { ok: false, error: "Gagal memuat profil" };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: null })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: "Gagal menghapus foto profil" };
  }

  await removeAvatarObject(
    supabase,
    (current as { avatar_url: string | null } | null)?.avatar_url ?? null,
  );

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Mark the first-login guide as finished. */
export async function completeOnboarding(): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Gagal menyimpan status panduan" };
  }

  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Re-open the guide from the profile menu or settings. */
export async function reopenOnboarding(): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({
      onboarding_completed_at: null,
      getting_started_dismissed_at: null,
    })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Gagal membuka panduan" };
  }

  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  return { ok: true };
}

/** Hide the dashboard getting-started checklist. */
export async function dismissGettingStarted(): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data, error } = await supabase
    .from("profiles")
    .update({ getting_started_dismissed_at: new Date().toISOString() })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Gagal menyimpan checklist" };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

/**
 * Turn a Labs experiment on or off for the signed-in user. Released and retired
 * keys are rejected, so this action can never expose finished or removed work.
 */
export async function setFeatureFlag(values: {
  key: string;
  enabled: boolean;
}): Promise<ActionResult> {
  const parsed = featureToggleSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Fitur tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { key, enabled } = parsed.data;

  if (FEATURES[key].stage !== "labs") {
    return { ok: false, error: "Fitur ini tidak bisa diubah" };
  }

  const { data: profile, error: readError } = await supabase
    .from("profiles")
    .select("features")
    .eq("id", user.id)
    .maybeSingle();

  if (readError || !profile) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  const next: Record<string, boolean> = {
    ...((profile.features ?? {}) as Record<string, boolean>),
  };
  if (enabled) {
    next[key] = true;
  } else {
    delete next[key];
  }

  const { error } = await supabase
    .from("profiles")
    .update({ features: next })
    .eq("id", user.id);

  if (error) {
    return { ok: false, error: "Gagal menyimpan fitur" };
  }

  const { error: eventError } = await supabase.from("feature_events").insert({
    user_id: user.id,
    feature_key: key,
    kind: enabled ? "enabled" : "disabled",
  });

  // The toggle already saved. A missing audit row must not undo it.
  if (eventError) {
    console.error("feature event failed:", eventError.message);
  }

  revalidatePath("/pengaturan");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Record a use or a vote for a Labs experiment. */export async function recordFeatureEvent(values: {
  key: string;
  kind: FeatureEventKind;
  note?: string;
}): Promise<ActionResult> {
  const parsed = featureEventSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Masukan tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { key, kind, note } = parsed.data;

  const rateLimit =
    kind === "helpful" || kind === "not_helpful"
      ? await enforceRateLimit(supabase, "feature-vote", 60, 3600)
      : await enforceRateLimit(supabase, "feature-event", 60, 3600);
  if (!rateLimit.ok) return rateLimit;

  if (kind === "helpful" || kind === "not_helpful") {
    // A vote is standing state, not an append-only event. Replacing the
    // previous vote keeps one row per feature and makes a repeat click
    // idempotent instead of hitting the vote unique index.
    const { error: deleteError } = await supabase
      .from("feature_events")
      .delete()
      .eq("user_id", user.id)
      .eq("feature_key", key)
      .in("kind", ["helpful", "not_helpful"]);

    if (deleteError) {
      return { ok: false, error: "Gagal menyimpan masukan" };
    }
  }

  const { error } = await supabase.from("feature_events").insert({
    user_id: user.id,
    feature_key: key,
    kind,
    ...(note ? { note } : {}),
  });

  if (error) {
    // A concurrent click may have written the same standing vote first.
    if (error.code === "23505" && (kind === "helpful" || kind === "not_helpful")) {
      return { ok: true };
    }
    return { ok: false, error: "Gagal menyimpan masukan" };
  }

  return { ok: true };
}

/**
 * Save which dashboard widgets the user hides. Gated by the widget_shelf lab,
 * because the preference only has meaning while the shelf is available.
 */
export async function updateDashboardWidgets(values: {
  hidden: string[];
}): Promise<ActionResult> {
  const parsed = dashboardLayoutSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Widget dasbor tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const rateLimit = await enforceRateLimit(supabase, "profile-write", 60, 60);
  if (!rateLimit.ok) return rateLimit;

  const { data: profile, error: readError } = await supabase
    .from("profiles")
    .select("features")
    .eq("id", user.id)
    .maybeSingle();

  if (readError || !profile) {
    return { ok: false, error: "Profil tidak ditemukan" };
  }

  if (!isFeatureEnabled(profile, "widget_shelf")) {
    return { ok: false, error: "Fitur ini belum aktif" };
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ dashboard_layout: { hidden: parsed.data.hidden } })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: "Gagal menyimpan widget" };
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
