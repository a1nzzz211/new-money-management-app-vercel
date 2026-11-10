/**
 * Email/password sign-in exists for local testing. It is enabled by default in
 * development and off in production unless explicitly turned on, so the public
 * deployment keeps Google as the only way in.
 */
export function isPasswordLoginEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_ALLOW_PASSWORD_LOGIN;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return process.env.NODE_ENV !== "production";
}
