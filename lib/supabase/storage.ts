import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export const AVATAR_BUCKET = "avatars";
/** Signed URLs are short-lived; the path is what we persist in profiles. */
const AVATAR_SIGNED_URL_TTL = 60 * 60;

/** True when a stored avatar value is an external URL (e.g. Google OAuth). */
export function isRemoteAvatar(value: string | null | undefined): boolean {
  return Boolean(value && /^https?:\/\//i.test(value));
}

/**
 * Resolve the value stored in `profiles.avatar_url` to something an <img> can
 * use. OAuth avatars are already absolute URLs; uploaded avatars are private
 * storage paths and must be signed per request.
 */
export async function resolveAvatarUrl(
  client: Client,
  value: string | null | undefined,
): Promise<string | null> {
  if (!value) return null;
  if (isRemoteAvatar(value)) return value;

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
  if (!value || isRemoteAvatar(value)) return;

  try {
    await client.storage.from(AVATAR_BUCKET).remove([value]);
  } catch {
    // Old-object cleanup must not block the profile update.
  }
}
