import test from 'node:test';
import assert from 'node:assert/strict';
import { findDates, dayOf } from './dates.js';
const near = dayOf('2026-10-20'),
  iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10),
  days = (t, n = near) => findDates(t, n).map((x) => (x.from === x.to ? iso(x.from) : `${iso(x.from)}/${iso(x.to)}`)).join(' ');
const same = (cases) => cases.forEach(([a, b, n]) => assert.equal(days(a, n && dayOf(n)), b, a));
test('single days, however they are written', () => same([['14 September', '2026-09-14'], ['September 14', '2026-09-14'], ['Mon 14 Sep', '2026-09-14'], ['14.09.2026', '2026-09-14'], ['2026-09-14', '2026-09-14'], ['14/09/2026', '2026-09-14'], ['09/14/2026', '2026-09-14'], ['5/6/2026', '']]));
test('stretches', () => same([['7 to 18 September', '2026-09-07/2026-09-18'], ['14-18 Sep', '2026-09-14/2026-09-18'], ['31 August to 11 September', '2026-08-31/2026-09-11'], ['between 3 and 24 September', '2026-09-03/2026-09-24'], ['Mon 14 Sep - Fri 18 Sep', '2026-09-14/2026-09-18']]));
test('"and" means two days, not everything between them', () => same([['3 and 24 September', '2026-09-03 2026-09-24'], ['3, 10 and 24 September', '2026-09-03 2026-09-10 2026-09-24'], ['3 September and 24 September', '2026-09-03 2026-09-24']]));
test('across the new year', () => same([['22 December to 2 January 2027', '2026-12-22/2027-01-02'], ['December 22 to January 2, 2027', '2026-12-22/2027-01-02'], ['22 December to 2 January', '2026-12-22/2027-01-02', '2026-12-01'], ['22 December to 2 January', '2025-12-22/2026-01-02', '2026-01-10']]));
