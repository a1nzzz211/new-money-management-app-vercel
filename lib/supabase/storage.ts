import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export const AVATAR_BUCKET = "avatars";
/** Signed URLs are short-lived; the path is what we persist in profiles. */
const AVATAR_SIGNED_URL_TTL = 60 * 60;

function isAbsoluteUrl(value: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(value);
}

/** True when a stored avatar value is an external HTTPS URL (e.g. Google OAuth). */
export function isRemoteAvatar(value: string | null | undefined): boolean {
  return Boolean(value && /^https:\/\//i.test(value));
}

/**
 * Sniff the real image type from its magic bytes. The MIME type declared by the
 * client is only a hint and must not decide what gets stored.
 */
export function detectAvatarMime(
  bytes: Uint8Array,
): "image/jpeg" | "image/png" | "image/webp" | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

/**
 * Resolve the value stored in `profiles.avatar_url` to something an <img> can
 * use. OAuth avatars are already absolute HTTPS URLs; uploaded avatars are
 * private storage paths and must be signed per request. Legacy `http://` values
 * are treated as unusable instead of being rendered.
 */
export async function resolveAvatarUrl(
  client: Client,
  value: string | null | undefined,
): Promise<string | null> {
  if (!value) return null;
  if (isRemoteAvatar(value)) return value;
  if (isAbsoluteUrl(value)) return null;

  const { data, error } = await client.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(value, AVATAR_SIGNED_URL_TTL);

  if (error) return null;
  return data?.signedUrl ?? null;
}

/** Best-effort cleanup of a previous uploaded avatar. Never throws. */
export async function removeAvatarObject(
  client: Client,
  value: string | null | undefined,
): Promise<void> {
  if (!value || isAbsoluteUrl(value)) return;

  try {
    await client.storage.from(AVATAR_BUCKET).remove([value]);
  } catch {
    // Old-object cleanup must not block the profile update.
  }
}
