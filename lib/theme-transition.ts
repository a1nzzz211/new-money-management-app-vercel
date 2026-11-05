import type { ThemeMode } from "@/lib/types";

const THEME_TRANSITION_CLASS = "theme-transition";
const THEME_TRANSITION_MS = 800;
const THEME_CLASSES = ["light", "dark"] as const;

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => unknown;
};

let removeTimer: number | null = null;

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function resolveTheme(theme: ThemeMode): "light" | "dark" {
  if (theme !== "system") return theme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyThemeClass(theme: ThemeMode): void {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);

  root.classList.remove(...THEME_CLASSES);
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
}

/**
 * CSS fallback for browsers without View Transitions: enables color
 * transitions for a short window so the light/dark swap still fades.
 */
export function beginThemeTransition(): void {
  if (typeof window === "undefined") return;

  if (prefersReducedMotion()) return;

  const root = document.documentElement;
  root.classList.add(THEME_TRANSITION_CLASS);

  if (removeTimer !== null) window.clearTimeout(removeTimer);
  removeTimer = window.setTimeout(() => {
    root.classList.remove(THEME_TRANSITION_CLASS);
    removeTimer = null;
  }, THEME_TRANSITION_MS);
}

/**
 * Applies the theme through a single compositor cross-fade when the browser
 * supports View Transitions. This keeps every surface (background, cards,
 * menus, text) fading at the same rate instead of repainting each element.
 */
export function applyTheme(
  theme: ThemeMode,
  setTheme: (theme: ThemeMode) => void,
): void {
  if (typeof document === "undefined") {
    setTheme(theme);
    return;
  }

  const viewDocument = document as ViewTransitionDocument;

  if (!viewDocument.startViewTransition || prefersReducedMotion()) {
    beginThemeTransition();
    setTheme(theme);
    return;
  }

  try {
    viewDocument.startViewTransition(() => {
      // Apply the class synchronously so the new snapshot captures the theme,
      // then let next-themes sync its state and localStorage.
      applyThemeClass(theme);
      setTheme(theme);
    });
  } catch {
    beginThemeTransition();
    setTheme(theme);
  }
}
