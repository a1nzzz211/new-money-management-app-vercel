export const RATE_LIMIT_ACTIONS = [
  "export",
  "avatar-upload",
  "prune-challenge",
  "prune-data",
  "finance-write",
  "finance-read",
  "profile-write",
  "feature-event",
  "feature-vote",
  "notification-write",
  "income-post",
  "savings-settle",
] as const;

export type RateLimitAction = (typeof RATE_LIMIT_ACTIONS)[number];
