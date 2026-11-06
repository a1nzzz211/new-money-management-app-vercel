const DEFAULT_REDIRECT = "/dashboard";

/**
 * Only allow same-origin relative paths. Without this, `next=@evil.com` or
 * `next=//evil.com` would turn the callback redirect into an open redirect.
 */
export function safeRedirectPath(next: string | null): string {
  if (
    !next ||
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\")
  ) {
    return DEFAULT_REDIRECT;
  }

  // URL normalizes backslashes and encoded slashes; compare the resolved origin.
  const resolved = new URL(next, "http://localhost");
  if (resolved.origin !== "http://localhost") {
    return DEFAULT_REDIRECT;
  }

  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}
