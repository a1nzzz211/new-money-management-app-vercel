/**
 * Email/password sign-in exists for local testing. It is enabled by default in
 * development and off in production unless explicitly turned on, so the public
 * deployment keeps Google as the only way in.
 *
 * Preview deployments set `NEXT_PUBLIC_AUTH_MODE=password`. That mode enables
 * the password form and hides the Google button, because previews talk to their
 * own Supabase project and have no OAuth redirect configured.
 */
export function isPasswordLoginEnabled(): boolean {
  if (process.env.NEXT_PUBLIC_AUTH_MODE === "password") return true;

  const flag = process.env.NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}

export function isGoogleLoginEnabled(): boolean {
  return process.env.NEXT_PUBLIC_AUTH_MODE !== "password";
}
