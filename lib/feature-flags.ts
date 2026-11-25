/**
 * Toggle Free / Premium tier UI & gating across the app.
 * Set NEXT_PUBLIC_ENABLE_PREMIUM_TIERS=true in .env.local to re-enable.
 */
export const ENABLE_PREMIUM_TIERS =
  process.env.NEXT_PUBLIC_ENABLE_PREMIUM_TIERS === "true"
