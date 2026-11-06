import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Session cookies are only read on the server: the app never creates a browser
 * Supabase client, so HttpOnly keeps the tokens out of reach of injected JS.
 * `secure` is off in development so the cookie still works on http://localhost.
 */
export const AUTH_COOKIE_OPTIONS: CookieOptionsWithName = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
