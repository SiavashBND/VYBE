import { randomBytes } from 'node:crypto';

/** URL slug that keeps Persian letters: "کافه لمیز!" → "کافه-لمیز". */
export function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[‌\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

export const shortId = (): string => randomBytes(3).toString('hex');
