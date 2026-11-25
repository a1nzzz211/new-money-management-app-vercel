import { isKnownActionMessage } from "@/lib/i18n/action-errors";

export type ActionFailure = { ok: false; error: string };

/**
 * Log the real database detail and return a safe message. App-authored guard
 * messages pass through; anything else becomes the caller's fallback.
 */
export function actionFailure(
  context: string,
  error: { message?: string | null; code?: string | null } | null,
  fallback: string,
): ActionFailure {
  console.error(`[action:${context}]`, {
    code: error?.code ?? null,
    message: error?.message ?? null,
  });

  const message = error?.message?.trim() ?? "";
  return { ok: false, error: isKnownActionMessage(message) ? message : fallback };
}
