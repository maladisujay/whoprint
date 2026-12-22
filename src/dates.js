// Reads dates out of ordinary text. A day is a number: days since January 1, 1970.
const M = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const W = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const TH = '(?:st|nd|rd|th)?';
const TO = '\\s*(?:to|until|till|through|thru|-|–|—)\\s*(?:and including\\s*)?';
// "3 and 24 September" are two days. Only "between 3 and 24 September" is a stretch.
const STRETCH = [['', TO], ['between\\s+', '\\s+and\\s+']];
const DAY = `(?:(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?,?\\s+)?`;
const mon = (s) => MON.indexOf(s.slice(0, 3).toLowerCase());
export const day = (y, m, d) => {
  const t = new Date(Date.UTC(y, m, d));
  return t.getUTCMonth() === m && t.getUTCDate() === d ? Math.round(t / 864e5) : null;
};
export const dayOf = (iso) => {
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(iso || '');
  return m ? day(+m[1], m[2] - 1, +m[3]) : null;
};
export const weekday = (n) => (((n + 4) % 7) + 7) % 7;
export const monthName = (n) => new Date(n * 864e5).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });

// near: a day close to the text, used when no year is written
export function findDates(text, near) {
  text = String(text ?? '');
  const out = [],
    used = [];
  const free = (a, b) => !used.some(([x, y]) => a < y && x < b);
  const put = (m, x) => {
    if (x.from === null || x.to === null || !free(m.index, m.index + m[0].length)) return;
    used.push([m.index, m.index + m[0].length]);
    out.push({ start: m.index, end: m.index + m[0].length, ...x });
  };
  const at = (d, mo, y) => {
    d = +d;
    if (y) return day(+y, mo, d);
    const base = new Date(near * 864e5).getUTCFullYear();
    let best = null;
    for (const k of [base - 1, base, base + 1]) {
      const n = day(k, mo, d);
      if (n !== null && (best === null || Math.abs(n - near) < Math.abs(best - near))) best = n;
    }
    return best;
  };
  const each = (re, f) => {
    for (const m of text.matchAll(new RegExp(re, 'giu'))) f(m);
  };
  const range = (m, a, b) => a !== null && b !== null && a <= b && put(m, { from: a, to: b, kind: 'range' });
  // from December to January: the start is in the year before, or the end in the year after
  const across = (m, a, b, end) => {
    if (a !== null && b !== null && a > b) {
      const year = (n, k) => {
        const d = new Date(n * 864e5);
        return day(d.getUTCFullYear() + k, d.getUTCMonth(), d.getUTCDate());
      };
      const back = year(a, -1),
        on = year(b, 1);
      if (end || (back !== null && Math.abs(back - near) < Math.abs(a - near))) a = back;
      else b = on;
      if (a === null || b === null || b - a > 200) return;
    }
    range(m, a, b);
  };
  for (const [pre, to] of STRETCH) {
    each(`${pre}(\\d{4}-\\d\\d-\\d\\d)${to}(\\d{4}-\\d\\d-\\d\\d)`, (m) => range(m, dayOf(m[1]), dayOf(m[2])));
    each(`\\b${pre}${DAY}(\\d{1,2})${TH}\\s+(?:of\\s+)?(${M})\\b\\.?(?:,?\\s+(\\d{4}))?${to}${DAY}(\\d{1,2})${TH}\\s+(?:of\\s+)?(${M})\\b\\.?(?:,?\\s+(\\d{4}))?`, (m) => across(m, at(m[1], mon(m[2]), m[3] || m[6]), at(m[4], mon(m[5]), m[6]), m[6] && !m[3]));
    each(`\\b${pre}${DAY}(${M})\\.?\\s+(\\d{1,2})${TH}(?:,?\\s+(\\d{4}))?${to}${DAY}(${M})\\.?\\s+(\\d{1,2})${TH}\\b(?:,?\\s+(\\d{4}))?`, (m) => across(m, at(m[2], mon(m[1]), m[3] || m[6]), at(m[5], mon(m[4]), m[6]), m[6] && !m[3]));
    each(`\\b${pre}${DAY}(\\d{1,2})${TH}${to}${DAY}(\\d{1,2})${TH}\\s+(?:of\\s+)?(${M})\\b\\.?(?:,?\\s+(\\d{4}))?`, (m) => range(m, at(m[1], mon(m[3]), m[4]), at(m[2], mon(m[3]), m[4])));
    each(`\\b${pre}${DAY}(${M})\\.?\\s+(\\d{1,2})${TH}${to}(\\d{1,2})${TH}\\b(?!:)(?:,?\\s+(\\d{4}))?`, (m) => range(m, at(m[2], mon(m[1]), m[4]), at(m[3], mon(m[1]), m[4])));
  }
  // the 3 in "3 and 24 September"
  each(`\\b(\\d{1,2})${TH}(?=(?:\\s*,\\s*\\d{1,2}${TH})*\\s*(?:,\\s*and|,|and|&)\\s*\\d{1,2}${TH}\\s+(?:of\\s+)?(${M})\\b\\.?(?:,?\\s+(\\d{4}))?)`, (m) => put(m, { from: at(m[1], mon(m[2]), m[3]), to: at(m[1], mon(m[2]), m[3]), kind: 'day' }));
  const single = (m, n) => {
    if (n === null) return;
    const before = text.slice(Math.max(0, m.index - 18), m.index);
    if (/\b(week (of|from|beginning|starting|commencing)|w\/c)\s*$/i.test(before)) put(m, { from: n, to: n + 6, kind: 'week' });
    else if (/\b(until|till|through|up to|ends?|ending)\s*$/i.test(before)) put(m, { from: n - 21, to: n, kind: 'until' });
    else put(m, { from: n, to: n, kind: 'day', open: /\b(from|since|starting|starts?)\s*$/i.test(before) || undefined });
  };
  each(`\\b(\\d{4}-\\d\\d-\\d\\d)`, (m) => single(m, dayOf(m[1])));
  each(`\\b${DAY}(\\d{1,2})${TH}\\s+(?:of\\s+)?(${M})\\b\\.?(?:,?\\s+(\\d{4}))?`, (m) => single(m, at(m[1], mon(m[2]), m[3])));
  each(`\\b${DAY}(${M})\\.?\\s+(\\d{1,2})${TH}\\b(?!:)(?:,?\\s+(\\d{4}))?`, (m) => single(m, at(m[2], mon(m[1]), m[3])));
  // "the first week of November", "the last Sunday of September", and "Sat 10" in a list for one month
  each(`\\b(first|second|third|fourth|last) week (?:of|in) (${M})\\b(?:\\s+(\\d{4}))?`, (m) => {
    const k = ['first', 'second', 'third', 'fourth'].indexOf(m[1].toLowerCase()),
      a = at(1, mon(m[2]), m[3]),
      e = new Date(a * 864e5),
      len = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + 1, 0)).getUTCDate();
    put(m, k < 0 ? { from: a + len - 7, to: a + len - 1, kind: 'week' } : { from: a + 7 * k, to: a + 7 * k + 6, kind: 'week' });
  });
  each(`\\b(first|second|third|fourth|last) (${W.join('|')}) (?:of|in) (${M})\\b(?:\\s+(\\d{4}))?`, (m) => {
    const k = ['first', 'second', 'third', 'fourth'].indexOf(m[1].toLowerCase()),
      a = at(1, mon(m[3]), m[4]),
      e = new Date(a * 864e5),
      len = new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth() + 1, 0)).getUTCDate();
    let n = a + ((W.indexOf(m[2].toLowerCase()) - weekday(a) + 7) % 7);
    if (k < 0) while (n + 7 < a + len) n += 7;
    else n += 7 * k;
    put(m, { from: n, to: n, kind: 'day' });
  });
  const only = [...new Set([...text.matchAll(new RegExp(`\\b(${M})\\b`, 'gi'))].filter((m) => /^[A-Z]/.test(m[1])).map((m) => mon(m[1])))];
  if (only.length)
    each(`\\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?\\s+(\\d{1,2})${TH}\\b(?![:.]\\d|\\s*(?:${M}))`, (m) => {
      const n = at(m[2], only[0]);
      if (n !== null && W[weekday(n)].startsWith(m[1].toLowerCase())) put(m, { from: n, to: n, kind: 'day' });
    });
  each(`\\b(\\d{1,2})\\.(\\d{1,2})\\.(\\d{4})\\b`, (m) => m[2] <= 12 && single(m, day(+m[3], m[2] - 1, +m[1])));
  each(`\\b(\\d{1,2})/(\\d{1,2})/(\\d{4})\\b`, (m) => single(m, m[1] > 12 ? day(+m[3], m[2] - 1, +m[1]) : m[2] > 12 ? day(+m[3], m[1] - 1, +m[2]) : null));
  for (const m of text.matchAll(new RegExp(`\\b(${M})\\b(?:\\s+(\\d{4}))?`, 'gi'))) {
    if (/^(may|mar|march)$/i.test(m[1]) && (!/^M/.test(m[1]) || !/\b(in|of|by|until|since|from|to|early|late|mid|every|last|next|this|during|through|all|and)\W*$/i.test(text.slice(Math.max(0, m.index - 9), m.index)))) continue;
    if (!/^[A-Z]/.test(m[1])) continue;
    const a = at(1, mon(m[1]), m[2]);
    if (a === null) continue;
    const d = new Date(a * 864e5);
    put(m, { from: a, to: Math.round(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0) / 864e5), kind: 'month' });
  }
  for (const m of text.matchAll(/\b(?:in|during|over|this|last|that) (?:the )?(summer|winter|spring|autumn|fall)\b/gi)) {
    const q = { spring: [2, 4], summer: [5, 7], autumn: [8, 10], fall: [8, 10], winter: [11, 13] }[m[1].toLowerCase()],
      y = new Date(near * 864e5).getUTCFullYear();
    put(m, { from: day(y, q[0], 1), to: Math.round(Date.UTC(y, q[1] + 1, 0) / 864e5), kind: 'season' });
  }
  // "on Wednesday" means the first Wednesday after the last full date before it
  out.sort((a, b) => a.start - b.start);
  const days = out.filter((x) => x.kind === 'day');
  for (const m of text.matchAll(/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/gi)) {
    if (!free(m.index, m.index + m[0].length)) continue;
    const back = days.filter((d) => d.start < m.index).at(-1) || days[0];
    if (!back) continue;
    const gap = (W.indexOf(m[0].toLowerCase()) - weekday(back.from) + 7) % 7;
    out.push({ start: m.index, end: m.index + m[0].length, from: back.from + gap, to: back.from + gap, kind: 'day', loose: true });
  }
  for (const x of out) if (text[x.end - 1] === '.') x.end--;
  return out.sort((a, b) => a.start - b.start);
}
