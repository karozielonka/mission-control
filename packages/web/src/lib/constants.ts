// Auto-refresh cadence + "stale" threshold for the in-app data
export const REFRESH_INTERVAL_MS = 60_000;
export const STALE_REFRESH_MINUTES = 20;
export const AUTO_REFRESH_MS = 3 * 60_000;
export const REFOCUS_REFRESH_MS = 60_000;

// Age tiers (in hours) for open PRs / waiting tickets
export const AGE_WARM_HOURS = 24;
export const AGE_STALE_HOURS = 72;
