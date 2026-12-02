/** Stamp rule DSL stored in Stamp.rule (JSON). */
export type StampRule =
  | { type: 'count'; count: number; categorySlug?: string; verifiedOnly?: boolean }
  | { type: 'distinct_businesses'; count: number; categorySlug?: string };

export interface StampProgress {
  slug: string;
  name: string;
  description: string;
  iconUrl: string;
  earned: boolean;
  earnedAt: string | null;
  current: number;
  target: number;
}
