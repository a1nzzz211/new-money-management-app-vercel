/** App-bound interactions stay inside the 150–220 ms budget. */
export const UI_DURATION = 0.18;

/** Landing-only showcase motion, 300–600 ms. */
export const SHOWCASE_DURATION = 0.45;

/** Gap between staggered children, kept under 80 ms. */
export const REVEAL_STAGGER = 0.06;

/** Fast settle with a short tail, no bounce for content. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/** The same curve for CSS transitions and keyframes. */
export const EASE_OUT_CSS = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Pill glide: quick and slightly under-damped, never wobbly. */
export const SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.8,
} as const;
