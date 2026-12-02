/**
 * Jalali (Shamsi) date + Persian digit helpers. Dates are stored in UTC and shown in
 * Asia/Tehran with the Persian calendar via Intl (no extra dependency).
 */
export const TZ = 'Asia/Tehran';
const FA = '۰۱۲۳۴۵۶۷۸۹';

export function faNum(n: number | string): string {
  return String(n).replace(/\d/g, (d) => FA[Number(d)] ?? d);
}

export function faCount(n: number): string {
  return new Intl.NumberFormat('fa-IR').format(n);
}

const make = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-arabext', { timeZone: TZ, ...opts });
const fmtDate = make({ day: 'numeric', month: 'long' });
const fmtFull = make({ day: 'numeric', month: 'long', year: 'numeric' });
const fmtWeekday = make({ weekday: 'long' });
const fmtWeekdayShort = make({ weekday: 'short' });
const fmtTime = make({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const fmtDayNum = make({ day: 'numeric' });
const fmtMonth = make({ month: 'long', year: 'numeric' });
const fmtKey = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const d = (v: Date | string) => (typeof v === 'string' ? new Date(v) : v);

/** "۱۲ آذر" */
export const jDate = (v: Date | string) => fmtDate.format(d(v));
/** "۱۲ آذر ۱۴۰۵" */
export const jFullDate = (v: Date | string) => fmtFull.format(d(v));
/** "۲۰:۳۰" */
export const jTime = (v: Date | string) => fmtTime.format(d(v));
/** "پنجشنبه" */
export const jWeekday = (v: Date | string) => fmtWeekday.format(d(v));
export const jWeekdayShort = (v: Date | string) => fmtWeekdayShort.format(d(v));
export const jDayNum = (v: Date | string) => fmtDayNum.format(d(v));
/** "آذر ۱۴۰۵" */
export const jMonth = (v: Date | string) => fmtMonth.format(d(v));
/** Tehran calendar day key "YYYY-MM-DD" (Gregorian), for grouping. */
export const dayKey = (v: Date | string) => fmtKey.format(d(v));

/** "امروز" / "فردا" / "پنجشنبه ۱۴ آذر" + time. */
export function jWhen(v: Date | string, now = new Date()): string {
  const k = dayKey(v);
  const time = jTime(v);
  if (k === dayKey(now)) return `امروز ${time}`;
  if (k === dayKey(new Date(now.getTime() + 86400_000))) return `فردا ${time}`;
  return `${jWeekday(v)} ${jDate(v)} · ${time}`;
}

/** Saturday-first week (Iranian week) containing `ref`, as Tehran-midnight instants. */
export function weekDays(ref = new Date()): Date[] {
  const tehranNow = new Date(ref.toLocaleString('en-US', { timeZone: TZ }));
  const offsetMs = ref.getTime() - tehranNow.getTime();
  const local = new Date(tehranNow);
  local.setHours(0, 0, 0, 0);
  const sinceSat = (local.getDay() + 1) % 7; // Sat=0 … Fri=6
  local.setDate(local.getDate() - sinceSat);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(local);
    x.setDate(local.getDate() + i);
    return new Date(x.getTime() + offsetMs);
  });
}

/** An instant for a Tehran wall-clock time on the given Tehran day. */
export function atTehran(day: Date, hh: number, mm = 0): Date {
  const key = dayKey(day);
  return new Date(`${key}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+03:30`);
}

/** "۴۵۰ هزار تومان" style price. */
export function toman(n: number | null | undefined): string {
  if (n == null) return '';
  if (n === 0) return 'رایگان';
  if (n >= 1_000_000) return `${faNum(+(n / 1_000_000).toFixed(1))} میلیون تومان`;
  if (n >= 1_000) return `${faNum(Math.round(n / 1_000))} هزار تومان`;
  return `${faNum(n)} تومان`;
}

export function km(n: number | null | undefined): string {
  if (n == null) return '';
  return n < 1 ? `${faNum(Math.round(n * 1000))} متر` : `${faNum(+n.toFixed(1))} کیلومتر`;
}
