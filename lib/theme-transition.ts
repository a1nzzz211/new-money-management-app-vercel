const THEME_TRANSITION_CLASS = "theme-transition";
const THEME_TRANSITION_MS = 600;

let removeTimer: number | null = null;

/**
 * Enables a short window where color-related CSS transitions are active, so a
 * light/dark switch fades instead of snapping. Call this right before
 * `setTheme`; the class is removed once the fade is done.
 */
export function beginThemeTransition(): void {
  if (typeof window === "undefined") return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const root = document.documentElement;
  root.classList.add(THEME_TRANSITION_CLASS);

  if (removeTimer !== null) window.clearTimeout(removeTimer);
  removeTimer = window.setTimeout(() => {
    root.classList.remove(THEME_TRANSITION_CLASS);
    removeTimer = null;
  }, THEME_TRANSITION_MS);
}
