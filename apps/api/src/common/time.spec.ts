import { isValidHours, minutesOpenFrom, tehranClock } from './time';

// 2026-12-05 is a Saturday. Tehran = UTC+03:30.
const at = (iso: string) => new Date(iso);

describe('time helpers', () => {
  it('reads the Tehran clock', () => {
    expect(tehranClock(at('2026-12-05T16:30:00Z'))).toEqual({ day: 'sat', minutes: 20 * 60 });
  });

  it('computes minutes open, including past midnight', () => {
    const hours = {
      sat: [['09:00', '23:00']] as Array<[string, string]>,
      fri: [['18:00', '02:00']] as Array<[string, string]>,
    };
    expect(minutesOpenFrom(hours, at('2026-12-05T16:30:00Z'))).toBe(180); // sat 20:00 → 23:00
    expect(minutesOpenFrom(hours, at('2026-12-05T20:00:00Z'))).toBe(0); // sat 23:30
    // Sat 01:00 Tehran is still Friday's late range.
    expect(minutesOpenFrom(hours, at('2026-12-04T21:30:00Z'))).toBe(60);
  });

  it('validates hours JSON', () => {
    expect(isValidHours({ sat: [['09:00', '23:00']] })).toBe(true);
    expect(isValidHours({ xyz: [] })).toBe(false);
    expect(isValidHours({ sat: [['9', '23:00']] })).toBe(false);
  });
});
