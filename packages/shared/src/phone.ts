const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Converts Persian/Arabic digits to ASCII. */
export function toEnDigits(input: string): string {
  return input.replace(/[۰-۹٠-٩]/g, (d) => {
    const fa = FA_DIGITS.indexOf(d);
    return String(fa >= 0 ? fa : AR_DIGITS.indexOf(d));
  });
}

/** Converts ASCII digits to Persian digits for display. */
export function toFaDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => FA_DIGITS[Number(d)] ?? d);
}

/**
 * Normalizes an Iranian mobile number to 09XXXXXXXXX. Returns null if invalid.
 * Accepts +98 / 0098 / 98 / 9 prefixes, spaces, dashes and Persian digits.
 */
export function normalizeIranPhone(input: string): string | null {
  let p = toEnDigits(input).replace(/[\s\-()]/g, '');
  if (p.startsWith('+98')) p = `0${p.slice(3)}`;
  else if (p.startsWith('0098')) p = `0${p.slice(4)}`;
  else if (p.startsWith('98') && p.length === 12) p = `0${p.slice(2)}`;
  else if (p.startsWith('9') && p.length === 10) p = `0${p}`;
  return /^09\d{9}$/.test(p) ? p : null;
}
