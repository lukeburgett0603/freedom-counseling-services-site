// Checks the Week | Month | Year math on Inquiry trends.
// Run: npm run test:trends
import assert from 'node:assert/strict';
import { buildTrend } from '../src/lib/inquiryTrends.ts';

const at = (y, m, d, status = 'new', h = 12) => ({ created_at: new Date(y, m - 1, d, h).toISOString(), status });
const now = new Date(2026, 11, 15, 12);

// Freedom today: records start partway through September 2026.
const recent = [at(2026, 9, 9), at(2026, 9, 20, 'scheduled'), at(2026, 10, 3, 'scheduled'), at(2026, 12, 14), at(2026, 12, 15, 'new', 8)];
let t = buildTrend(recent, 'month', 0, now);
assert.deepEqual(t.buckets.map((b) => b.count), [null, null, null, null, null, null, null, null, 2, 1, 0, 2]);
assert.equal(t.buckets[8].clients, 1);
assert.equal(t.buckets[8].partial, true);
assert.equal(t.buckets[9].partial, false);
assert.equal(t.buckets[11].current, true);
assert.ok(t.buckets.every((b) => b.lastYear === null));
assert.equal(t.canGoBack, false);
assert.equal(t.canGoForward, false);

// Weeks: ten of them, Monday start, the last one is this week.
t = buildTrend(recent, 'week', 0, now);
assert.equal(t.buckets.length, 10);
assert.equal(t.buckets[9].label, 'This week');
assert.equal(t.buckets[9].count, 2);
assert.equal(t.buckets[0].name, 'Week of Oct 12, 2026');
assert.equal(t.canGoBack, true);
// One screen back ends the week before, with no gap and no overlap.
t = buildTrend(recent, 'week', 1, now);
assert.equal(t.buckets[9].name, 'Week of Oct 5, 2026');
assert.equal(t.buckets.reduce((n, b) => n + (b.count ?? 0), 0), 3);
assert.equal(t.canGoForward, true);
assert.equal(t.canGoBack, false);

// Years: all shown, the running one labelled.
t = buildTrend(recent, 'year', 0, now);
assert.deepEqual(t.buckets.map((b) => [b.label, b.count]), [['2026 so far', 5]]);

// The next year: a partly recorded year or month is never compared.
const mid2027 = new Date(2027, 8, 15, 12);
const twoYears = [...recent, at(2027, 9, 10), at(2027, 9, 14), at(2027, 8, 2)];
t = buildTrend(twoYears, 'month', 0, mid2027);
assert.equal(t.buckets[7].lastYear, null); // Aug 2026: not recorded
assert.equal(t.buckets[8].lastYear, null); // Sep 2026: started on the 9th
assert.equal(t.canGoBack, true);
assert.equal(buildTrend(twoYears, 'year', 0, mid2027).buckets[1].lastYear, null);

// A month in progress compares with the same point last year, a finished
// month with the whole of it.
const nov2027 = new Date(2027, 11, 14, 18);
t = buildTrend(twoYears, 'month', 0, nov2027);
assert.equal(t.buckets[9].lastYear, 1); // Oct 2026, whole month
assert.equal(t.buckets[11].lastYear, 1); // Dec 1-14 2026 only, not the 15th
// Same for years once a full one is recorded.
const full = [at(2025, 1, 1, 'new', 0), at(2025, 6, 1), at(2025, 12, 20), at(2026, 2, 1)];
t = buildTrend(full, 'year', 0, now);
assert.equal(t.buckets[0].partial, false);
assert.equal(t.buckets[1].lastYear, 2);

// Months never drop or double an inquiry, clock changes included.
const daily = Array.from({ length: 365 }, (_, i) => ({ created_at: new Date(2025, 0, 1 + i, i % 24).toISOString(), status: 'new' }));
t = buildTrend(daily, 'month', 1, now);
assert.equal(t.buckets.reduce((n, b) => n + b.count, 0), 365);
assert.equal(t.buckets[1].count, 28);

// No inquiries at all.
for (const v of ['week', 'month', 'year']) assert.ok(buildTrend([], v, 0, now).buckets.every((b) => b.count === null));
console.log('Inquiry trends: all checks passed.');
