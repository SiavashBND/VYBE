/**
 * Tags used by the «الان چی کار کنم؟» quick filter. Stored on Business.tags / Event.tags.
 * Companion tags mirror the Companion enum; time tags describe when a place shines.
 */
export const COMPANION_TAGS = {
  SOLO: { tag: 'with:solo', label: 'تنهایی' },
  FRIENDS: { tag: 'with:friends', label: 'با رفقا' },
  DATE: { tag: 'with:date', label: 'دونفره' },
  GROUP: { tag: 'with:group', label: 'گروهی' },
  FAMILY: { tag: 'with:family', label: 'خانوادگی' },
} as const;
export type CompanionKey = keyof typeof COMPANION_TAGS;

export const BUDGET_LABELS = { LOW: 'اقتصادی', MID: 'متوسط', HIGH: 'لاکچری' } as const;
export type BudgetKey = keyof typeof BUDGET_LABELS;

/** Time windows (minutes) for the quick filter. */
export const NOW_WINDOWS = [
  { minutes: 120, label: 'یکی دو ساعت' },
  { minutes: 240, label: 'یه عصر' },
  { minutes: 480, label: 'کل امشب' },
] as const;
