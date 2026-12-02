/** Time helpers. Storage is UTC; business hours are local Tehran time (Asia/Tehran, no DST). */
export const TZ = 'Asia/Tehran';
export const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;
export type Day = (typeof DAYS)[number];
export type OpeningHours = Partial<Record<Day, Array<[string, string]>>>;

const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Day-of-week and minutes-since-midnight in Tehran for a UTC instant. */
export function tehranClock(d: Date): { day: Day; minutes: number } {
  const parts = Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value]));
  const day = String(parts.weekday).toLowerCase().slice(0, 3) as Day;
  return { day, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export function isValidHours(v: unknown): v is OpeningHours {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  return Object.entries(v).every(
    ([k, ranges]) =>
      (DAYS as readonly string[]).includes(k) &&
      Array.isArray(ranges) &&
      ranges.every(
        (r) =>
          Array.isArray(r) &&
          r.length === 2 &&
          r.every((t) => typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)),
      ),
  );
}

/**
 * Minutes the place stays open from `at` (0 if closed). Handles ranges past midnight
 * (e.g. ["18:00","02:00"]) by checking the previous day's late ranges.
 */
export function minutesOpenFrom(hours: OpeningHours | null | undefined, at: Date): number {
  if (!hours) return 0;
  const { day, minutes } = tehranClock(at);
  const idx = DAYS.indexOf(day);
  const prev = DAYS[(idx + 6) % 7] as Day;
  for (const [open, close] of hours[day] ?? []) {
    const o = toMin(open);
    let c = toMin(close);
    if (c <= o) c += 1440;
    if (minutes >= o && minutes < c) return c - minutes;
  }
  for (const [open, close] of hours[prev] ?? []) {
    const o = toMin(open);
    const c = toMin(close);
    if (c <= o && minutes < c) return c - minutes;
  }
  return 0;
}

export const isOpenAt = (hours: OpeningHours | null | undefined, at: Date) =>
  minutesOpenFrom(hours, at) > 0;

export function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86400_000);
}
