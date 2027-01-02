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
  var t = TIMES[(Date.UTC(2027, m, dd) - Date.UTC(2027, 0, 1)) / DAY].map(function (x) { return day + x * MIN; });
  if (mithl === 2) t[3] += asrGap(day);
  return t;
}
var mithl = 1; // which Asr everything uses: 1 or 2
function setMithl(n) { mithl = n === 2 ? 2 : 1; }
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
  return hijriOf(day, adj);
}
function hijriOf(day, adj) { // Hijri date of the daylight part of a day
  day += (adj || 0) * DAY;
  var best = null;
  HIJRI.forEach(function (h) { if (Date.parse(h[0]) <= day) best = h; });
  if (!best) return null;
  var d = Math.round((day - Date.parse(best[0])) / DAY) + 1;
  return d > 30 ? null : { d: d, m: best[1], y: best[2] };
}
// Sunnah fasts for a day, or '' when there is none or fasting is not allowed.
function sunnahFast(day, adj) {
  var h = hijriOf(day, adj), wd = new Date(day).getUTCDay();
  if (!h || h.m === 9 || (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13)) return '';
  if (h.m === 12 && h.d === 9) return 'Arafah';
  if (h.m === 1 && (h.d === 9 || h.d === 10)) return h.d === 10 ? 'Ashura' : '9 Muharram, with Ashura';
  if (h.m === 8 && h.d >= 29) return ''; // Ramadan may be about to start
  var out = [];
  if (wd === 1) out.push('Monday');
  if (wd === 4) out.push('Thursday');
  if (h.d >= 13 && h.d <= 15) out.push('white day');
  return out.join(' and ');
}
// The mosque's website gives 12:25 in winter. It publishes no summer time, so the Zuhr start is used then.
var JUMUAH_WINTER = 12 * 60 + 25;
function jumuahAt(day) { return london(day + DAY / 2).getTime() === day + DAY / 2 ? day + JUMUAH_WINTER * MIN : timesFor(day)[2]; }
// The mosque prints only mithl 1 (shadow = object's height). Mithl 2 (twice the height) adds
// the calculated gap between the two sun angles over London; within 2 minutes of aladhan.com all through 2027.
function asrGap(day) {
  var R = Math.PI / 180, lat = 51.5074 * R, n = (day - Date.UTC(new Date(day).getUTCFullYear(), 0, 1)) / DAY;
  var dec = -23.44 * R * Math.cos(2 * Math.PI * (n + 10.5) / 365);
  function mins(m) { // solar noon until the shadow is m heights longer than at noon
    var alt = Math.atan(1 / (m + Math.tan(lat - dec)));
    return Math.acos((Math.sin(alt) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))) / R * 4;
  }
  return Math.round(mins(2) - mins(1)) * MIN;
}
function isFriday(day) { return new Date(day).getUTCDay() === 5; }

// What the "next" card shows: { name, at, from, notes }.
function nextCard(ts, adj) {
  var p = prayerState(ts), today = dayStart(ts), t = timesFor(p.day), h = hijriOf(p.day, adj), notes = [];
  var c = { name: PRAYERS[p.next].en, at: p.nextAt, from: p.from, notes: notes };
  var fastDay = ts < t[4] ? p.day : p.day + DAY, hf = hijriOf(fastDay, adj), ramadan = !!hf && hf.m === 9;
  var friday = isFriday(p.day), jumuah = jumuahAt(p.day);
  if (friday && ts >= t[1] && ts < jumuah) { c.name = 'Jumu’ah'; c.at = jumuah; c.from = t[1]; }
  if (ramadan && ts < t[4]) {
    notes.push('Ramadan day ' + hf.d + ' · ' + c.name + ' at ' + fmt(c.at));
    c.name = 'Iftar'; c.at = t[4]; c.from = t[0];
  } else if (ramadan) {
    if (p.current === 4) c.name = 'Suhoor ends';
    notes.push('Ramadan day ' + hf.d + (fastDay === today ? ' today' : ' tomorrow'));
  } else if (ts >= t[4]) {
    var fast = sunnahFast(fastDay, adj);
    if (fast) notes.push('Fast ' + (fastDay === today ? 'today' : 'tomorrow') + ': ' + fast);
  }
  if (p.current === 0) notes.push('Fajr ends at sunrise, ' + fmt(p.sunrise));
  else if (friday && ts < t[4]) notes.push('Read Surah al-Kahf today');
  return c;
}
function fmt(ts) { return london(ts).toISOString().slice(11, 16); } // 24-hour UK time
function arDigits(n) { return String(n).replace(/\d/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'[c]; }); }
if (typeof module !== 'undefined') module.exports = { TIMES: TIMES, HIJRI: HIJRI, MONTHS: MONTHS, prayerState: prayerState, hijri: hijri, fmt: fmt, isDaytime: isDaytime, sunnahFast: sunnahFast, nextCard: nextCard, jumuahAt: jumuahAt, setMithl: setMithl, asrGap: asrGap, london: london, arDigits: arDigits };
