/** Entitlement keys read from PlanEntitlement. Never branch on plan names in code. */
export const ENTITLEMENTS = {
  /** "basic" = totals only, "detailed" = daily series + breakdown. */
  BIZ_ANALYTICS: 'biz.analytics',
  /** Number of featured campaign slots a business may run at once. */
  BIZ_FEATURED_SLOTS: 'biz.featured_slots',
  /** Max photos in a business gallery. */
  BIZ_GALLERY_LIMIT: 'biz.gallery_limit',
  /** Advanced planner features (phase 2). */
  PLANNER_ADVANCED: 'planner.advanced',
  /** Max saved items for users. */
  PLANNER_SAVED_LIMIT: 'planner.saved_limit',
} as const;
export type EntitlementKey = (typeof ENTITLEMENTS)[keyof typeof ENTITLEMENTS];
