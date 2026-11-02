"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireUser } from "@/lib/actions/helpers";
import { AVATAR_BUCKET, removeAvatarObject } from "@/lib/supabase/storage";
import type { AppLocale, ThemeMode } from "@/lib/types";
import {
  AVATAR_MAX_BYTES,
  AVATAR_MIME_TYPES,
  localeSchema,
  preferencesSchema,
  profileSchema,
  themeSchema,
  type ActionResult,
} from "@/lib/validation";

const PREFERENCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

async function writePreferenceCookies(values: {
  locale?: AppLocale;
  theme?: ThemeMode;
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

export async function updatePreferences(values: {
  locale: AppLocale;
  theme: ThemeMode;
}): Promise<ActionResult> {
  const parsed = preferencesSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Preferensi tidak valid",
    };
  }

  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

  const { data, error } = await supabase
    .from("profiles")
    .update({
      locale: parsed.data.locale,
      theme: parsed.data.theme,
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

  await writePreferenceCookies(parsed.data);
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

  const file = formData.get("avatar");
  if (!file || typeof file === "string") {
    return { ok: false, error: "Pilih foto terlebih dahulu" };
  }

  const upload = file as File;

  if (!AVATAR_MIME_TYPES.includes(upload.type as (typeof AVATAR_MIME_TYPES)[number])) {
    return {
      ok: false,
      error: "Format foto harus JPG, PNG, atau WebP",
    };
  }

  if (upload.size > AVATAR_MAX_BYTES) {
    return { ok: false, error: "Ukuran foto maksimal 2 MB" };
  }

  if (upload.size === 0) {
    return { ok: false, error: "File foto kosong" };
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
    upload.type === "image/jpeg"
      ? "jpg"
      : upload.type === "image/png"
        ? "png"
        : "webp";
  const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, upload, {
      contentType: upload.type,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    return {
      ok: false,
      error:
        uploadError.message ||
        "Gagal mengunggah foto. Pastikan bucket avatars sudah dibuat.",
    };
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

export async function removeAvatar(): Promise<ActionResult> {
  const auth = await requireUser();
  if (!auth.ok) return auth;
  const { supabase, user } = auth;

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
