const DEFAULT_SITE_URL = "http://localhost:3000";

/** Absolute base URL for server-side redirects, without a trailing slash. */
export function siteBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL?.trim() || DEFAULT_SITE_URL).replace(
    /\/+$/,
    "",
  );
}
