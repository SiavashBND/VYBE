/**
 * Feature flag keys. Every user-facing feature ships behind one of these, default OFF.
 * Flags live in the FeatureFlag table and are toggled from /admin/flags.
 */
export const FLAGS = {
  DISCOVER_NOW: 'discover.now',
  PLANNER: 'planner',
  PLANNER_REMINDERS: 'planner.reminders',
  PASSPORT: 'passport',
  CHECKIN: 'passport.checkin',
  STAMPS: 'passport.stamps',
  SHARE_CARD: 'passport.share_card',
  BIZ_PANEL: 'biz.panel',
  PUBLIC_PROFILE: 'users.public_profile',
  REPORTS: 'reports',
} as const;
export type FlagKey = (typeof FLAGS)[keyof typeof FLAGS];

export const FLAG_DESCRIPTIONS: Record<FlagKey, string> = {
  'discover.now': 'Quick filter «الان چی کار کنم؟»',
  planner: 'Saved items + personal planner',
  'planner.reminders': 'Planner reminders (push + in-app)',
  passport: 'Experience Passport',
  'passport.checkin': 'QR check-in',
  'passport.stamps': 'Stamps engine + album',
  'passport.share_card': 'Shareable experience card',
  'biz.panel': 'Business panel (/biz)',
  'users.public_profile': 'Public profile pages (/u/:username)',
  reports: 'Report content button',
};

export type ResolvedFlags = Record<string, boolean>;
