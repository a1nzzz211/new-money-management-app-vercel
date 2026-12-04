const DEFAULT_REDIRECT = "/dashboard";

/** Fixed base used only to parse and normalize candidate paths. */
const PARSE_BASE = "http://localhost";

/** Control characters and backslashes are normalized by URL parsing into separators. */
const UNSAFE_INPUT = /[\u0000-\u001f\u007f\\]/;

/**
 * Only allow same-origin relative paths. Without this, `next=@evil.com`,
 * `next=//evil.com`, or a dot-segment payload such as `next=/..//evil.com`
 * (which normalizes to `//evil.com`) would turn the callback redirect into an
 * open redirect.
 */
export function safeRedirectPath(next: string | null): string {
  if (!next || !next.startsWith("/") || UNSAFE_INPUT.test(next)) {
    return DEFAULT_REDIRECT;
  }

  let resolved: URL;
  try {
    resolved = new URL(next, PARSE_BASE);
  } catch {
    return DEFAULT_REDIRECT;
  }

  // URL normalizes backslashes, encoded separators, and dot segments.
  if (resolved.origin !== PARSE_BASE || resolved.pathname.startsWith("//")) {
    return DEFAULT_REDIRECT;
  }

  return `${resolved.pathname}${resolved.search}${resolved.hash}`;
}
