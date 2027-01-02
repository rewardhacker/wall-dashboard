// Run: node test.js
const a = require('assert'), L = require('./logic.js');
const at = s => Date.parse(s);
a.equal(L.TIMES.length, 365);
L.TIMES.forEach((r, i) => { a.equal(r.length, 6); for (let k = 1; k < 6; k++) a(r[k] > r[k - 1], 'order day ' + i);
  if (i) r.forEach((x, k) => a(Math.abs(x - L.TIMES[i - 1][k]) <= 4, 'jump day ' + i)); });
L.HIJRI.forEach((h, i) => { if (!i) return; const p = L.HIJRI[i - 1], n = (Date.parse(h[0]) - Date.parse(p[0])) / 864e5;
  a(n === 29 || n === 30, h[0]); a.equal(h[1], p[1] % 12 + 1); a.equal(h[2], p[2] + (h[1] === 1 ? 1 : 0)); });
const show = s => { const p = L.prayerState(at(s)); return [p.current, p.next, L.fmt(p.nextAt), Math.round((p.nextAt - at(s)) / 6e4)]; };
a.deepEqual(show('2026-12-26T23:20:00Z'), [4, 0, '06:25', 425]);   // after Isha: counts to Fajr, not midnight
a.deepEqual(show('2026-12-27T00:30:00Z'), [4, 0, '06:25', 355]);   // after midnight still Isha
a.deepEqual(show('2026-12-27T07:00:00Z').slice(0, 3), [0, 1, '12:06']);
a.equal(show('2026-12-27T09:00:00Z')[0], -1);                      // between sunrise and Zuhr
a.deepEqual(show('2027-08-01T20:00:00Z').slice(1, 3), [4, '21:57']); // printed page, 1 Aug
a.deepEqual(show('2027-03-28T10:00:00Z').slice(1, 3), [1, L.fmt(at('2027-03-28T00:00:00Z') + L.TIMES[86][2] * 6e4)]);
a.equal(L.fmt(at('2027-03-28T00:59:00Z')), '00:59'); a.equal(L.fmt(at('2027-03-28T01:00:00Z')), '02:00');
a.equal(L.fmt(at('2027-10-31T01:00:00Z')), '01:00');
a.deepEqual(L.hijri(at('2026-12-26T12:00:00Z')), { d: 17, m: 7, y: 1448 }); // as shown on iccuk.org
a.equal(L.hijri(at('2026-12-26T18:00:00Z')).d, 18); a.equal(L.hijri(at('2026-12-26T12:00:00Z'), -1).d, 16);
a.deepEqual(L.hijri(at('2027-06-06T12:00:00Z')), { d: 1, m: 1, y: 1449 });
for (let t = at('2026-12-20T00:00:00Z'); t < at('2029-01-05T00:00:00Z'); t += 17 * 6e4) { const p = L.prayerState(t); a(p.nextAt > t && p.from <= t && p.nextAt - p.from < 13 * 36e5, new Date(t).toISOString()); }
a(L.prayerState(at('2026-12-27T08:10:00Z')).avoid); a(!L.prayerState(at('2026-12-27T10:00:00Z')).avoid);

// Modes. 2027: Ramadan 8 Feb-8 Mar, Eid 9 Mar, 9 Dhul Hijjah 15 May, 10 Muharram 15 Jun.
const day = s => Date.parse(s + 'T00:00:00Z'), card = (s, adj) => { const c = L.nextCard(at(s), adj); return [c.name, L.fmt(c.at), ...c.notes]; };
const fast = (s, adj) => L.sunnahFast(day(s), adj);
a.deepEqual(card('2026-12-27T20:00:00Z'), ['Fajr', '06:25', 'Fast tomorrow: Monday']);
a.deepEqual(card('2026-12-28T01:00:00Z'), ['Fajr', '06:25', 'Fast today: Monday']);
a.deepEqual(card('2026-12-29T20:00:00Z'), ['Fajr', '06:26']);
a.equal(fast('2027-01-21'), 'Thursday and white day');
a.equal(fast('2027-05-15'), 'Arafah'); ['16', '17', '18', '19'].forEach(d => a.equal(fast('2027-05-' + d), ''));
a.equal(fast('2027-06-15'), 'Ashura'); a.equal(fast('2027-06-14'), '9 Muharram, with Ashura');
a.equal(fast('2027-02-08'), ''); a.equal(fast('2027-03-09'), ''); a.equal(fast('2027-03-11'), 'Thursday');
a.deepEqual(card('2027-02-07T20:00:00Z'), ['Suhoor ends', '05:47', 'Ramadan day 1 tomorrow']);
a.deepEqual(card('2027-02-08T02:00:00Z'), ['Suhoor ends', '05:47', 'Ramadan day 1 today']);
a.deepEqual(card('2027-02-08T10:00:00Z'), ['Iftar', '17:05', 'Ramadan day 1 · Zuhr at 12:20']);
a.deepEqual(card('2027-02-08T17:30:00Z'), ['Isha', '18:37', 'Ramadan day 2 tomorrow']);
a.deepEqual(card('2027-02-08T10:00:00Z', -1), ['Zuhr', '12:20']); // moon sighted a day later
a.deepEqual(card('2027-02-12T10:00:00Z'), ['Iftar', '17:12', 'Ramadan day 5 · Jumu’ah at 12:25', 'Read Surah al-Kahf today']);
a.deepEqual(card('2027-03-08T20:00:00Z'), ['Fajr', L.fmt(day('2027-03-09') + L.TIMES[67][0] * 6e4)]); // Eid eve
a.deepEqual(card('2027-01-01T10:00:00Z'), ['Jumu’ah', '12:25', 'Read Surah al-Kahf today']);
a.equal(card('2027-01-01T12:30:00Z')[0], 'Asr'); a.equal(card('2027-01-01T07:00:00Z')[2], 'Fajr ends at sunrise, 08:03');
a.equal(L.fmt(L.jumuahAt(day('2027-07-02'))), '13:10');
for (let t = at('2026-12-27T00:00:00Z'); t < at('2028-01-05T00:00:00Z'); t += 13 * 6e4) { const c = L.nextCard(t, 0); a(c.at > t && c.from <= t, new Date(t).toISOString()); c.notes.forEach(n => a(n.length < 46, n)); }
L.TIMES.forEach((r, i) => { const d = day('2027-01-01') + i * 864e5, g = L.asrGap(d) / 6e4; a(g >= 30 && g <= 75 && r[3] + g < r[4], 'mithl 2, day ' + i); });
L.setMithl(2);
a.deepEqual(show('2027-01-02T14:00:00Z').slice(0, 3), [1, 2, '14:18']); a.deepEqual(card('2027-01-02T14:00:00Z'), ['Asr', '14:18']); // still Zuhr until mithl 2
a.deepEqual(show('2027-06-21T17:45:00Z').slice(0, 2), [2, 3]); a.equal(show('2027-06-21T12:30:00Z')[2], '18:42');
L.setMithl(1); a.equal(show('2027-01-02T14:00:00Z')[0], 2);
console.log('all checks passed');
