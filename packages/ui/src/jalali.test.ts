import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { atTehran, dayKey, faNum, jDate, jTime, toman, weekDays } from './jalali.ts';

test('Persian digits and Jalali formatting', () => {
  assert.equal(faNum('3 از 10'), '۳ از ۱۰');
  assert.equal(jDate('2026-12-02T12:00:00Z'), '۱۱ آذر');
  assert.equal(jTime('2026-12-02T16:30:00Z'), '۲۰:۰۰');
});

test('weeks start on Saturday in Tehran', () => {
  const days = weekDays(new Date('2026-12-02T12:00:00Z')); // Wednesday
  assert.equal(days.length, 7);
  assert.equal(dayKey(days[0]!), '2026-11-28'); // Saturday
  assert.equal(dayKey(days[6]!), '2026-12-04'); // Friday
});

test('wall-clock helpers', () => {
  assert.equal(
    atTehran(new Date('2026-12-02T12:00:00Z'), 20).toISOString(),
    '2026-12-02T16:30:00.000Z',
  );
  assert.equal(toman(450000), '۴۵۰ هزار تومان');
  assert.equal(toman(0), 'رایگان');
});
