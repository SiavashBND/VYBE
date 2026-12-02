import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { GlobalFonts } from '@napi-rs/canvas';

let registered = false;

/** Registers self-hosted Vazirmatn (Arabic + Latin subsets) for server-side rendering. */
export function registerFonts(): void {
  if (registered) return;
  const pkg = dirname(require.resolve('@fontsource-variable/vazirmatn/package.json'));
  const files = join(pkg, 'files');
  // Each subset gets its own family; FONT lists them as fallbacks (Arabic → Latin → symbols).
  for (const f of readdirSync(files)) {
    if (f === 'vazirmatn-arabic-wght-normal.woff2')
      GlobalFonts.registerFromPath(join(files, f), 'VazirArabic');
    if (f === 'vazirmatn-latin-wght-normal.woff2')
      GlobalFonts.registerFromPath(join(files, f), 'VazirLatin');
  }
  registered = true;
}

/** DejaVu Sans (fonts-dejavu-core in the image) covers ★ and other symbols. */
export const FONT = 'VazirArabic, VazirLatin, DejaVu Sans';

/** Persian digits + Jalali date for rendered images. */
export function jalaliDate(d: Date): string {
  return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: 'Asia/Tehran',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}
