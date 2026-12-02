import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { normalizeIranPhone, toFaDigits } from './phone';

test('normalizes Iranian mobile numbers', () => {
  for (const v of [
    '09121234567',
    '+989121234567',
    '00989121234567',
    '989121234567',
    '9121234567',
    '۰۹۱۲ ۱۲۳ ۴۵۶۷',
  ]) {
    assert.equal(normalizeIranPhone(v), '09121234567');
  }
  assert.equal(normalizeIranPhone('0212345678'), null);
  assert.equal(normalizeIranPhone('abc'), null);
});

test('formats Persian digits', () => {
  assert.equal(toFaDigits('3 از 10'), '۳ از ۱۰');
});
