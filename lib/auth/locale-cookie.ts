/** One year, matching the other preference cookies. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Public pages read the `locale` cookie while the app reads `profiles.locale`.
 * Sign-in writes the cookie from the profile so both stay in the same language
 * on a new browser.
 */
export const LOCALE_COOKIE_OPTIONS = {
  path: "/",
  maxAge: LOCALE_COOKIE_MAX_AGE,
  sameSite: "lax",
} as const;
