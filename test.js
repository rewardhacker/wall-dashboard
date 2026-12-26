// Run: node test.js
const a = require('assert'), L = require('./logic.js');
const at = s => Date.parse(s);
a.equal(L.TIMES.length, 365);
L.TIMES.forEach((r, i) => { a.equal(r.length, 6); for (let k = 1; k < 6; k++) a(r[k] > r[k - 1], 'order day ' + i);
  if (i) r.forEach((x, k) => a(Math.abs(x - L.TIMES[i - 1][k]) <= 4, 'jump day ' + i)); });
L.HIJRI.forEach((h, i) => { if (!i) return; const p = L.HIJRI[i - 1], n = (Date.parse(h[0]) - Date.parse(p[0])) / 864e5;
  a(n === 29 || n === 30, h[0]); a.equal(h[1], p[1] % 12 + 1); a.equal(h[2], p[2] + (h[1] === 1 ? 1 : 0)); });
const show = s => { const p = L.prayerState(at(s)); return [p.current, p.next, L.fmt(p.nextAt), Math.round((p.nextAt - at(s)) / 6e4)]; };
a.deepEqual(show('2026-12-26T23:20:00Z'), [4, 0, '6:25', 425]);   // after Isha: counts to Fajr, not midnight
a.deepEqual(show('2026-12-27T00:30:00Z'), [4, 0, '6:25', 355]);   // after midnight still Isha
a.deepEqual(show('2026-12-27T07:00:00Z').slice(0, 3), [0, 1, '12:06']);
a.equal(show('2026-12-27T09:00:00Z')[0], -1);                      // between sunrise and Zuhr
a.deepEqual(show('2027-08-01T20:00:00Z').slice(1, 3), [4, '9:57']); // printed page, 1 Aug
a.deepEqual(show('2027-03-28T10:00:00Z').slice(1, 3), [1, L.fmt(at('2027-03-28T00:00:00Z') + L.TIMES[86][2] * 6e4)]);
a.equal(L.fmt(at('2027-03-28T00:59:00Z')), '12:59'); a.equal(L.fmt(at('2027-03-28T01:00:00Z')), '2:00');
a.equal(L.fmt(at('2027-10-31T01:00:00Z')), '1:00');
a.deepEqual(L.hijri(at('2026-12-26T12:00:00Z')), { d: 17, m: 7, y: 1448 }); // as shown on iccuk.org
a.equal(L.hijri(at('2026-12-26T18:00:00Z')).d, 18); a.equal(L.hijri(at('2026-12-26T12:00:00Z'), -1).d, 16);
a.deepEqual(L.hijri(at('2027-06-06T12:00:00Z')), { d: 1, m: 1, y: 1449 });
for (let t = at('2026-12-20T00:00:00Z'); t < at('2029-01-05T00:00:00Z'); t += 17 * 6e4) { const p = L.prayerState(t); a(p.nextAt > t && p.from <= t && p.nextAt - p.from < 13 * 36e5, new Date(t).toISOString()); }
a(L.prayerState(at('2026-12-27T08:10:00Z')).avoid); a(!L.prayerState(at('2026-12-27T10:00:00Z')).avoid);
console.log('all checks passed');
