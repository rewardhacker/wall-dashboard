// Prayer and Hijri logic. No DOM, so test.js can run it in Node.
if (typeof require !== 'undefined') { var _t = require('./timetable.js'), TIMES = _t.TIMES, HIJRI = _t.HIJRI; }
var MIN = 60000, DAY = 86400000;
var PRAYERS = [
  { en: 'Fajr', ar: 'الفجر', col: 0 }, { en: 'Zuhr', ar: 'الظهر', col: 2 }, { en: 'Asr', ar: 'العصر', col: 3 },
  { en: 'Maghrib', ar: 'المغرب', col: 4 }, { en: 'Isha', ar: 'العشاء', col: 5 }
];
var MONTHS = [
  ['Muharram', 'محرّم'], ['Safar', 'صفر'], ['Rabi al-Awwal', 'ربيع الأول'], ['Rabi al-Akhir', 'ربيع الآخر'],
  ['Jumada al-Ula', 'جمادى الأولى'], ['Jumada al-Akhirah', 'جمادى الآخرة'], ['Rajab', 'رجب'], ['Shaban', 'شعبان'],
  ['Ramadan', 'رمضان'], ['Shawwal', 'شوّال'], ['Dhul Qadah', 'ذو القعدة'], ['Dhul Hijjah', 'ذو الحجة']
];

function lastSunday(y, m) { var d = new Date(Date.UTC(y, m + 1, 0)); return d.getTime() - d.getUTCDay() * DAY; }
// UK clock as a Date to be read with getUTC*; independent of the tablet's time zone setting.
function london(ts) {
  var y = new Date(ts).getUTCFullYear();
  var bst = ts >= lastSunday(y, 2) + 60 * MIN && ts < lastSunday(y, 9) + 60 * MIN;
  return new Date(ts + (bst ? 60 * MIN : 0));
}
function dayStart(ts) { return Math.floor(london(ts).getTime() / DAY) * DAY; }
// ponytail: other years reuse the 2027 row for the same date; replace timetable.js each December.
function timesFor(day) {
  var d = new Date(day), m = d.getUTCMonth(), dd = d.getUTCDate();
  if (m === 1 && dd === 29) dd = 28;
  return TIMES[(Date.UTC(2027, m, dd) - Date.UTC(2027, 0, 1)) / DAY].map(function (x) { return day + x * MIN; });
}
function prayerState(ts) {
  var today = dayStart(ts), t = timesFor(today);
  var day = ts < t[0] ? today - DAY : today; // the prayer day runs Fajr to Fajr
  t = timesFor(day);
  var starts = PRAYERS.map(function (p) { return t[p.col]; }), cur = 0;
  starts.forEach(function (s, i) { if (ts >= s) cur = i; });
  var next = (cur + 1) % 5, nextAt = cur === 4 ? timesFor(day + DAY)[0] : starts[cur + 1];
  var avoid = (ts >= t[1] && ts < t[1] + 20 * MIN) || (ts >= t[2] - 3 * MIN && ts < t[2]) || (ts >= t[4] - 20 * MIN && ts < t[4]);
  return { day: day, starts: starts, sunrise: t[1], current: cur === 0 && ts >= t[1] ? -1 : cur,
    next: next, nextAt: nextAt, from: starts[cur], avoid: avoid };
}
function isDaytime(ts) { var t = timesFor(dayStart(ts)); return ts >= t[1] && ts < t[4]; }
function hijri(ts, adj) {
  var day = dayStart(ts);
  if (ts >= timesFor(day)[4]) day += DAY; // the Islamic day begins at Maghrib
  day += (adj || 0) * DAY;
  var best = null;
  HIJRI.forEach(function (h) { if (Date.parse(h[0]) <= day) best = h; });
  if (!best) return null;
  var d = Math.round((day - Date.parse(best[0])) / DAY) + 1;
  return d > 30 ? null : { d: d, m: best[1], y: best[2] };
}
function fmt(ts) { var d = london(ts), h = d.getUTCHours(), m = d.getUTCMinutes(); return (h % 12 || 12) + ':' + (m < 10 ? '0' : '') + m; }
function arDigits(n) { return String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }); }
if (typeof module !== 'undefined') module.exports = { TIMES: TIMES, HIJRI: HIJRI, MONTHS: MONTHS, prayerState: prayerState, hijri: hijri, fmt: fmt, isDaytime: isDaytime, london: london, arDigits: arDigits };
