// The clue finder. Plain code, no AI: it asks whether the words around a covered name point at that person in your work items, and how many others fit just as well.
import { findNames, plain } from './names.js';
import { findDates, day, dayOf, weekday } from './dates.js';

const set = (t) => new Set(t.split(/\s+/));
// Words that say nothing about who somebody is.
const STOP = set('a about above after again all almost also although always am an and any anyone anything are around as at be because been before being below between both but by can cannot could did do does doing done down during each either else enough even ever every everybody everyone everything few for from further get gets getting go goes going got had has have having he her here hers him his how however i if in into is it its just keep keeps kept know knew known last later least less let like likely made make makes making many may maybe me might mine more most much must my near nearly need needed needs neither never next no nobody none nor not nothing now of off often on once one only onto or other others our ours out over own per perhaps please quite rather really said same say says see seen several shall she should since so some somebody someone something soon still such sure take taken takes than that the their theirs them then there these they thing things this those though through to together too toward towards under until up upon us use used uses using very via want wanted wants was way we well went were what when where whether which while who whom whose why will with within without would yes yet you your yours two three four five six seven eight nine ten first second third new old good bad big small long short right left able actually already another away back come came become became ask asked asking tell told find found felt feel feels think thought saw look looked looking put set give given gave work works worked working day days week weeks month months year years hour hours minute minutes time times today yesterday tomorrow morning afternoon evening night monday tuesday wednesday thursday friday saturday sunday am pm january february march april june july august september october november december');
// Ordinary work words. They count a little.
const DULL = set('account action add agree answer area arrive ask assign base begin book bring build business call case change check choose clear close colleague comment company complete confirm contact continue copy correct course cover create customer date deal decide desk detail different discuss document early easy email end error everyday example expect explain fact fast feedback few file fill final finish fix follow form free friend full future general go good group guest half happen hard head hear help high hold idea important improve include inform information inside issue item job join keep kind large late lead learn leave line link list live local lose lot low mail main manage matter mean meet meeting member mention message mind minor miss mistake move name need note notice number office open order outside page paper part pass patient pay people person phone photo pick place plan play point possible post prepare present problem process product project proposal provide public question quick quiet reach read ready real reason receive record refer remember remove repeat replace reply report request require rest result return review room rule run save schedule section send serve service share shift short show sign simple single site situation slow sort speak special staff stage start state step stop story student subject suggest summary support system talk task team test text thank ticket top total train training try turn type understand update usual visit wait walk watch whole word world write wrong');
const IRREGULAR = Object.fromEntries('led:lead took:take drove:drive driven:drive ran:run wrote:write written:write met:meet held:hold spoke:speak spoken:speak sent:send taught:teach bought:buy broke:break broken:break flew:fly flown:fly fell:fall fallen:fall brought:bring sold:sell paid:pay built:build caught:catch chose:choose chosen:choose hid:hide hidden:hide lost:lose rang:ring sat:sit slept:sleep stood:stand swam:swim threw:throw thrown:throw wore:wear worn:wear won:win grew:grow began:begin begun:begin dealt:deal swept:sweep spent:spend swapped:swap swap:swap people:person children:child men:man women:woman photograph:photo photographs:photo picture:photo pictures:photo photos:photo image:photo holiday:leave holidays:leave vacation:leave pto:leave lorry:truck lorries:truck laptop:laptop kids:child boss:manager newcomer:joiner starter:joiner hire:joiner ill:sick unwell:sick illness:sick newborn:baby paternity:baby maternity:baby parental:baby babies:baby roster:rota rosters:rota rotas:rota vehicle:car vehicles:car van:car vans:car invoice:bill invoices:bill trainee:apprentice intern:apprentice graduate:apprentice graduates:apprentice apprentices:apprentice handbook:manual guidebook:manual conference:congress conferences:congress symposium:congress mended:repair mend:repair repaired:repair repairs:repair repairing:repair cook:chef cooks:chef chefs:chef physician:doctor doctors:doctor client:customer clients:customer purchased:buy purchase:buy purchases:buy allergy:allergic allergies:allergic wedding:marriage married:marriage bicycle:bike bicycles:bike bikes:bike lift:elevator elevators:elevator colour:color colours:color'.split(' ').map((x) => x.split(':')));
export function stem(w) {
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (w.length < 4 || /\d/.test(w)) return w;
  let s = w;
  if (/ies$/.test(s) && s.length > 4) s = s.slice(0, -3) + 'y';
  else if (/(sses|shes|ches|xes|zes)$/.test(s)) s = s.slice(0, -2);
  else if (/[^su]s$/.test(s)) s = s.slice(0, -1);
  if (/(ing|ed)$/.test(s) && s.length > 5) {
    const b = s.replace(/(ing|ed)$/, '');
    if (/[aeiouy]/.test(b)) s = /([bdfgmnprt])\1$/.test(b) ? b.slice(0, -1) : b;
  } else if (/(er|or|ment|ion|ly)$/.test(s) && s.length > 7) s = s.replace(/(er|or|ment|ion|ly)$/, '');
  return s.length > 4 ? s.replace(/e$/, '') : s;
}
const known = (w) => STOP.has(w);
const DULL_STEMS = new Set([...DULL].map(stem));

// [{ t: stem, i, j }] for every word that could be a clue
function tokens(text, skip = []) {
  const out = [];
  for (const m of text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}'’]*/gu)) {
    const i = m.index,
      j = i + m[0].length;
    if (skip.some((x) => i < x.end && x.start < j)) continue;
    const w = plain(m[0]).replace(/['’]s?$/, '');
    if (w.length < 2 || known(w) || (/^\d+$/.test(w) && w.length < 3)) continue;
    out.push({ t: stem(w), i, j });
  }
  return out;
}
// Do the new words still say what the source says? "Trained first aider" is no softer than "First-aid course".
export function echoes(words, source) {
  const list = (x) => tokens(x).map((k) => k.t).filter((x) => x.length > 2 && !DULL_STEMS.has(x)),
    there = list(source);
  return list(words).some((a) => there.some((b) => a === b || (Math.abs(a.length - b.length) < 4 && (a.startsWith(b) || b.startsWith(a)))));
}
export function sentences(text) {
  const out = [];
  let a = 0;
  const re = /[.!?]+["”’)]*(?=\s+[\p{Lu}\p{N}"“(\[]|\s*$)|\n+|;\s/gu;
  for (const m of text.matchAll(re)) {
    const b = m.index + m[0].length;
    if (/\b(\p{Lu}|Mr|Mrs|Ms|Dr|Prof|St|No|approx|e\.g|i\.e)$/u.test(text.slice(a, m.index)) && m[0][0] === '.') continue;
    if (text.slice(a, b).trim()) out.push([a, b]);
    a = b;
  }
  if (text.slice(a).trim()) out.push([a, text.length]);
  return out;
}

// One work item as plain text, exactly the text that quotes are checked against.
export function itemText(item, nameOf = (x) => x) {
  const who = (x) => nameOf(x) || '';
  return [
    item.summary,
    item.assignee && who(item.assignee) && `Assignee: ${who(item.assignee)}`,
    item.reporter && who(item.reporter) && `Reporter: ${who(item.reporter)}`,
    item.due && `Due: ${item.due}`,
    item.text,
    ...(item.comments || []).map((c) => `${who(c.by) || 'Someone'} commented${c.public ? ' to the customer' : ''}: ${String(c.text).replace(/\s*\n+\s*/g, ' ')}`),
  ]
    .filter(Boolean)
    .join('\n');
}

const AWAY = /\b(leave|holiday|vacation|annual leave|day off|days off|time off|off sick|sick|absent|absence|away|out of (the )?office|ooo|pto|parental|maternity|paternity|sabbatical|honeymoon|not in|off work|(?<!sign[- ]?|day |cut |take |drop |switch(ed)? |turn(ed)? )off (from|until|for|on)|: off\b)\b/i;
// "cannot take leave from 10 to 20 September" says nobody was away
const NOLEAVE = /\b(can(?:no|['’])t|could(?:n['’]t| not)|may not|must not|mustn['’]t|nobody|no one|no|cancel(?:led|ed|s)?|declin\w+|reject\w+|refus\w+)\b[^.;:]{0,25}\b(leave|holiday|vacation|time off|days? off|pto)\b|\b(leave|holiday|vacation|pto)\b[^.;:]{0,20}\b(cancel\w*|declin\w+|reject\w+|refus\w+)\b/i;
const RETURN = /\b(back|return(ed|ing|s)?|first (day|shift|morning|week) (back|after|in)|came in again|rejoined)\b/i;
const AWAY_DRAFT = /\b(on leave|leave|holiday|vacation|time (away|off)|(weeks?|days?|months?|fortnight) (away|off)|(?<!\b(metres?|meters?|feet|foot|miles?|steps?|km|far|right|straight|put|puts|took|take|threw|throw|gave|give|get|got|walk|walked|ran|run|turned|turn|moved|move|sent|send|pulled|cleared|passed|went|go|going|stepped|carried|hidden|locked|taken|given|minutes?|seconds?|hours?) )away|off sick|sick|absence|absent|fortnight|travel(l)?ing|honeymoon)\b/i;
const OWNER = /\b(had|has|have|owned?|owner|held|handled|handling|responsible|assigned|in charge|looking after|took (over|on)|taking (over|on)|worked on|working on|picked up|was doing|led|ran|the one who)\b.{0,30}\b(task|item|ticket|job|case|it|work|request|issue|this|project|order|update|fix)\b|\b(owner|responsible|in charge|assigned)\b/i;
const OPPOSITE = [
  ['early', 'late'],
  ['morning', 'evening', 'night', 'afternoon'],
  ['day', 'night'],
  ['north', 'south', 'east', 'west'],
  ['upstairs', 'downstairs'],
];
const SHIFT = /\b(shift|rota|roster|on[- ]call|duty|rostered|cover(ing|s|ed)?|night|late|early|standby|weekend)\b/i;
const LIST = /\b(rota|roster|on[- ]call|schedule|calendar|leave|holidays?|absences?|minutes|weekly|meeting notes|shifts|shift plan|who is (in|out)|out of office)\b/i;
const clash = (a, b) => OPPOSITE.some((g) => g.some((x) => a.has(x) && !b.has(x) && g.some((y) => y !== x && b.has(y) && !a.has(y))));
const lowWords = (t) => new Set(plain(t).match(/[a-z]+/g) || []);

// "26 Oct Ana, 2 Nov Ben, 9 Nov Cem": days a week apart in a rota each stand for the whole week.
function weekly(dates, text) {
  const list = dates.filter((d) => d.kind === 'day' && !d.loose);
  if (!/\b(rota|roster|on[- ]call|duty|standby|schedule|weekly|each week|one week)\b/i.test(text)) return dates;
  for (const [i, d] of list.entries()) {
    const n = list[i + 1],
      p = list[i - 1];
    if ((n && n.from - d.from === 7) || (!n && p && d.from - (p.first ?? p.from) === 7)) ((d.first = d.from), (d.to = d.from + 6), (d.kind = 'week'));
  }
  return dates;
}
// What a work item says about each person in it: one fact per person and clause.
export function factsOf(item, index, near) {
  const text = item.body,
    names = findNames(text, index),
    written = /\b20\d\d\b/.exec(item.summary || ''),
    // "Leave calendar 2027" is about that year, whenever it was written
    base = written ? day(+written[0], 6, 1) : dayOf(item.created) ?? near,
    dates = weekly(findDates(text, base), text),
    lines = [],
    out = [];
  let a = 0;
  for (const l of text.split('\n')) (lines.push([a, a + l.length]), (a += l.length + 1));
  const top = tokens(text.slice(...lines[0]), []),
    titleTokens = top.map((x) => x.t),
    title = text.slice(...lines[0]);
  const push = (f) => out.push({ item: item.key, titleTokens, ...f });
  for (const [k, [i, j]] of lines.entries()) {
    const line = text.slice(i, j),
      field = /^(Assignee|Reporter): /.exec(line),
      said = /^(.+?) commented( to the customer)?: /.exec(line);
    if (field && k < 4) {
      const n = names.find((x) => x.start >= i && x.end <= j);
      if (n?.ids.length && !LIST.test(title))
        push({
          who: n.ids, field: field[1].toLowerCase(), i, j, own: tokens(line, names).filter(() => false), title: true,
          around: tokens(text, names).map((x) => x.t), dates: dates.map((d) => ({ ...d })), away: false, text: line,
        });
      continue;
    }
    if (/^Due: /.test(line) && k < 5) continue;
    const from = said ? i + said[0].length : i,
      author = said && names.find((x) => x.start >= i && x.end <= from);
    let head = null;
    // "Nurse in charge: Monday Ana; Tuesday Ben": the words before the colon belong to everybody in the list
    const colon = /^[^:;.!?\n]{4,90}:\s/.exec(text.slice(from, j)),
      intro = colon && !names.some((x) => x.start >= from && x.end <= from + colon[0].length) ? tokens(colon[0], []) : [];
    for (const [sa, sb] of sentences(text.slice(from, j)).map(([x, y]) => [x + from, y + from])) {
      const here = names.filter((x) => x.start >= sa && x.end <= sb && x.ids.length),
        sText = text.slice(sa, sb);
      const sDates = dates.filter((d) => d.start >= sa && d.end <= sb);
      if (author) push({ who: author.ids, field: 'comment', i: sa, j: sb, own: tokens(sText, []).map((x) => ({ ...x, i: x.i + sa, j: x.j + sa })), around: [], dates: sDates, away: AWAY.test(sText) && /\b(i|i'm|i’m|my|me)\b/i.test(sText), text: sText, weight: 0.8 });
      if (!here.length) {
        // "September leave." or "Purchasing, 7 September." sets the scene for the sentences after it
        if (sText.trim().split(/\s+/).length <= 7) head = [sa, sb];
        continue;
      }
      // people joined by "and" or a comma share their words; anyone else gets the words up to the next person
      const groups = [];
      for (const n of here) {
        const g = groups.at(-1);
        if (g && /^\s*(,|and|&|or|\/|with|,\s*and|plus)?\s*$/i.test(text.slice(g.end, n.start))) (g.names.push(n), (g.end = n.end));
        else groups.push({ start: n.start, end: n.end, names: [n] });
      }
      const pre = [sa, groups[0].start],
        preTokens = tokens(text.slice(...pre), []).map((x) => ({ ...x, i: x.i + sa, j: x.j + sa }));
      groups.forEach((g, q) => {
        const lead = (g2) => {
          const d = g2 && dates.find((d) => d.end <= g2.start && d.start >= sa && /^\s*[:\-–—,(]?\s*$/.test(text.slice(d.end, g2.start)));
          return d ? d.start : g2?.start;
        };
        const start = lead(g),
          stop = lead(groups[q + 1]) ?? sb,
          own = tokens(text.slice(g.end, stop), []).map((x) => ({ ...x, i: x.i + g.end, j: x.j + g.end })),
          clause = text.slice(start, stop),
          mine = dates.filter((d) => d.start >= start && d.end <= stop),
          shared = dates.filter((d) => d.start >= sa && d.end <= pre[1]),
          scene = head ? dates.filter((d) => d.start >= head[0] && d.end <= head[1]) : [];
        const from1 = q === 0 ? sa : start;
        const awayHere = !NOLEAVE.test(text.slice(pre[0], stop)) && (AWAY.test(clause) || (AWAY.test(text.slice(...pre)) && mine.length) || ((AWAY.test(title) || (head && AWAY.test(text.slice(...head)))) && mine.length && own.length < 4));
        push({
          who: [...new Set(g.names.flatMap((n) => n.ids))], groupSize: g.names.length, field: 'text', i: from1, j: stop, own, pre: [...preTokens, ...intro],
          around: tokens(head ? text.slice(...head) : '', names).map((x) => x.t), dates: mine.length ? mine : shared.length ? shared : scene, loose: !mine.length && !shared.length, away: awayHere, text: text.slice(from1, stop), clause,
        });
      });
    }
  }
  // who else is on a line with the item's own subject
  return out;
}

export function prepare(items, people, { near, nameOf }) {
  const index = nameIndexOf(people),
    list = items.map((it) => ({ ...it, body: (it.body ?? itemText(it, nameOf)).slice(0, 8000) })),
    df = new Map();
  for (const it of list) for (const t of new Set(tokens(it.body, []).map((x) => x.t))) df.set(t, (df.get(t) || 0) + 1);
  const N = Math.max(list.length, 25),
    idf = (t) => Math.max(0.05, Math.log((N + 1) / ((df.get(t) || 0) + 0.6)) / Math.log((N + 1) / 1.6)) * (DULL_STEMS.has(t) ? 0.45 : 1);
  const facts = list.flatMap((it) => factsOf(it, index, near));
  return { items: list, facts, idf, near, away: facts.filter((f) => f.away && f.dates.length && f.who.length === 1) };
}
let nameIndexOf = null;
export const useIndex = (f) => (nameIndexOf = f);

// The words near one covered name, each with a weight: 1 in the same clause, less further away.
function hoodOf(text, spans, me, title, near) {
  const ss = sentences(text),
    dates = findDates(text, near),
    mine = spans.filter((x) => x.who === me),
    all = tokens(text, spans),
    hood = new Map(),
    own = [];
  const put = (tok, w) => {
    const k = tok.t,
      h = hood.get(k);
    if (!h || h.w < w) hood.set(k, { w, at: [tok] });
    else if (h.w === w) h.at.push(tok);
  };
  const inside = (a, b, w) => all.filter((x) => x.i >= a && x.j <= b).forEach((x) => put(x, w));
  const idx = [...new Set(mine.map((m) => ss.findIndex(([a, b]) => m.start >= a && m.end <= b)).filter((x) => x >= 0))];
  for (const k of idx) {
    const [a, b] = ss[k],
      others = spans.filter((x) => x.start >= a && x.end <= b && x.who !== me).map((x) => x.start),
      m = mine.find((x) => x.start >= a && x.end <= b),
      stop = Math.min(b, ...others.filter((x) => x > m.start)),
      go = Math.max(a, ...spans.filter((x) => x.start >= a && x.end <= m.start && x.who !== me).map((x) => x.end));
    inside(a, b, 0.55);
    inside(go, stop, 1);
    own.push([go, stop]);
    const next = ss[k + 1],
      prev = ss[k - 1];
    if (next && !spans.some((x) => x.start >= next[0] && x.end <= next[1] && x.who !== me)) {
      const they = /^\W*(they|she|he|their|her|his)\b/i.test(text.slice(...next));
      inside(...next, they ? 0.9 : 0.5);
      if (they) own.push(next);
    }
    if (prev) inside(...prev, spans.some((x) => x.start >= prev[0] && x.end <= prev[1] && x.who !== me) ? 0.35 : 0.6);
  }
  all.forEach((x) => put(x, 0.22));
  const titleHood = tokens(title || '', []).map((x) => x.t);
  titleHood.forEach((t) => !hood.has(t) && hood.set(t, { w: 0.22, at: [] }));
  // the day it happened: a date next to the name, else the last date before it
  const inOwn = (d) => own.some(([a, b]) => d.start >= a && d.end <= b),
    sent = idx.map((k) => ss[k]),
    inSent = (d) => sent.some(([a, b]) => d.start >= a && d.end <= b),
    first = mine[0]?.start ?? 0;
  const strong = dates.filter((d) => ['day', 'range', 'week'].includes(d.kind));
  let when = strong.filter(inOwn);
  if (!when.length) when = strong.filter(inSent);
  if (!when.length) when = strong.filter((d) => d.end <= first).slice(-1);
  if (!when.length) when = strong.slice(0, 1);
  const vague = dates.filter((d) => ['month', 'season', 'until'].includes(d.kind) && (inOwn(d) || inSent(d)));
  const ownText = own.map(([a, b]) => text.slice(a, b)).join(' ');
  return { hood, own, when, vague, dates: strong, text, ownText, ownWords: lowWords(ownText), mine, ss };
}

const DAY_WORD = (n) => ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][weekday(n)];
function scoreFact(f, h, P) {
  const why = [],
    hits = [],
    ft = new Map();
  const w = f.weight ?? 1;
  const add = (t, x) => ft.set(t, Math.max(ft.get(t) || 0, x));
  f.titleTokens.forEach((t) => add(t, f.title ? 0.85 : 0.5));
  (f.around || []).forEach((t) => add(t, f.title ? 0.45 : 0.45));
  (f.pre || []).forEach((x) => add(x.t, 0.85));
  (f.own || []).forEach((x) => add(x.t, 1));
  let score = 0,
    near = 0;
  for (const [t, x] of ft) {
    const d = h.hood.get(t);
    if (!d) continue;
    const v = P.idf(t) * x * d.w;
    if (v < 0.04) continue;
    score += v;
    if (d.w >= 0.5) near += v;
    hits.push({ t, v, at: d.at, w: d.w });
  }
  // two rare words in a row are worth more than two apart
  let date = null;
  if (f.away) {
    const back = RETURN.test(h.ownText) && AWAY_DRAFT.test(h.ownText),
      gone = !back && AWAY_DRAFT.test(h.ownText);
    if (back || gone)
      for (const d of f.dates)
        for (const x of h.when) {
          if (back && x.from > d.to && x.from - d.to <= 5) (date = { d, x, add: 2.2, why: 'back' });
          else if (gone && d.to - d.from < 60 && x.from >= d.from - 1 && x.to <= d.to + 1) date = { d, x, add: 2.1, why: 'away' };
        }
    // somebody who was away that day can't be the person who was there
    else if (h.when.some((x) => x.kind === 'day' && !x.loose && f.dates.some((d) => d.kind === 'range' && x.from > d.from && x.to < d.to))) return null;
    if (!date) return null;
  } else {
    if (clash(h.ownWords, lowWords(f.clause || f.text))) score *= 0.35;
    const duty = SHIFT.test(f.text) || f.titleTokens.some((t) => /^(rota|roster|shift|duty|oncall)$/.test(t));
    for (const d of f.dates)
      for (const x of [...h.when, ...h.vague]) {
        const exact = d.kind === 'day' && x.kind === 'day' && d.from === x.from,
          inside = ['range', 'week'].includes(d.kind) && ((x.from >= d.from && x.to <= d.to) || (d.kind === 'week' && x.kind === 'week' && Math.min(x.to, d.to) - Math.max(x.from, d.from) >= 3)),
          rough = d.kind === 'day' && ['month', 'season'].includes(x.kind) && d.from >= x.from && d.from <= x.to;
        const a = exact ? (f.title ? 0.55 : f.loose ? 0.4 : duty ? 1.1 : 0.8) : inside && duty ? 0.9 : inside ? 0.35 : rough ? 0.2 : 0;
        if (a && (!date || a > date.add)) date = { d, x, add: a, why: exact ? 'day' : 'during' };
      }
    // a rota for another week says nothing about this day
    if (!date && duty && f.dates.length && !f.loose && h.when.some((x) => x.kind === 'day' && !x.loose) && f.dates.every((d) => ['week', 'range', 'day'].includes(d.kind))) score *= 0.4;
  }
  if (date) (score += date.add, (near += date.add));
  if (f.title && score > 0.6 && f.field === 'assignee' && OWNER.test(h.ownText)) (score += 0.55, (near += 0.55), why.push('owner'));
  if (f.field === 'reporter') score *= 0.6;
  if (f.groupSize > 4) score *= 0.8;
  score *= w;
  return { score, near: near * w, hits, date, why, f };
}

// The words in the draft that give it away: at most two short stretches, copied exactly.
function clueWords(best, h) {
  const out = [];
  const spanAt = (i) => h.ss.find(([a, b]) => i >= a && i < b);
  if (best.date?.why === 'back' || best.date?.why === 'away') {
    const re = best.date.why === 'back' ? /\b(just |only |freshly )?(back|return(?:ed|ing)?|first (?:day|shift|morning|week))\b[^.,;!?]*/i : /\b[^.,;!?]{0,40}?\b(leave|holiday|vacation|away|off|sick|break|trip)\b[^.,;!?]*/i;
    for (const [a, b] of h.own) {
      const m = re.exec(h.text.slice(a, b));
      if (m) {
        // "On 23 December Mitch Davis was away": only "was away", because the name is covered anyway
        const key = /\b(leave|holiday|vacation|away|off|sick|break|trip|back|return\w*|first)\b/i;
        let s = a + m.index,
          e = s + m[0].trimEnd().length;
        for (const n of h.mine) if (n.start < e && s < n.end) key.test(h.text.slice(n.end, e)) ? (s = n.end) : (e = n.start);
        while (s < e && /[\s,;:]/.test(h.text[s])) s++;
        while (e > s && /[\s,;:]/.test(h.text[e - 1])) e--;
        if (e > s) out.push({ start: s, end: e });
        break;
      }
    }
  }
  const hits = best.hits.filter((x) => x.at.length && x.v >= 0.12).sort((a, b) => b.v - a.v);
  if (hits.length && !(out.length && best.date.add > 2)) {
    // the stretch of at most twelve words with the most weight
    const pos = hits.flatMap((x) => x.at.map((p) => ({ ...p, v: x.v, w: x.w }))).sort((a, b) => a.i - b.i);
    let top = null;
    for (let a = 0; a < pos.length; a++)
      for (let b = a; b < pos.length; b++) {
        const s = spanAt(pos[a].i);
        if (!s || pos[b].j > s[1]) break;
        const piece = h.text.slice(pos[a].i, pos[b].j);
        if (piece.split(/\s+/).length > 13 || h.mine.some((m) => m.start < pos[b].j && pos[a].i < m.end)) break;
        const seen = new Map();
        pos.slice(a, b + 1).forEach((p) => seen.set(p.t, Math.max(seen.get(p.t) || 0, p.v)));
        const v = [...seen.values()].reduce((x, y) => x + y, 0) - piece.split(/\s+/).length * 0.01;
        if (!top || v > top.v) top = { v, start: pos[a].i, end: pos[b].j };
      }
    if (top) out.push({ start: top.start, end: top.end });
  }
  if (best.date?.x && (best.date.add >= 0.35) && !out.some((o) => best.date.x.start < o.end && o.start < best.date.x.end)) out.push({ start: best.date.x.start, end: best.date.x.end, date: true });
  return out.sort((a, b) => !!a.date - !!b.date).slice(0, 2).map((o) => ({ ...o, text: h.text.slice(o.start, o.end) }));
}

export const BAR = 1.75, // how much evidence it takes
  NEAR = 0.9, // and how much of it has to stand next to the name
  CLOSE = 0.72; // others this close to the best also "fit"

// Everyone the words fit, best first.
export function rank(h, P) {
  const by = new Map(),
    all = P.facts.map((f) => scoreFact(f, h, P)).filter(Boolean),
    // when a list names somebody for exactly that day, whoever filed the list isn't the one
    exact = new Set(all.filter((r) => r.f.field === 'text' && !r.f.loose && r.date?.why === 'day').map((r) => r.f.item));
  for (const r of all) {
    const f = r.f;
    if (f.title && exact.has(f.item)) ((r.score *= 0.5), (r.near *= 0.5));
    if (r.score < 0.5) continue;
    for (const id of f.who) {
      const o = by.get(id);
      if (!o || o.score < r.score) by.set(id, { id, ...r });
    }
  }
  let list = [...by.values()].sort((a, b) => b.score - a.score);
  // cross out people who were on leave that day, unless leave is what the words are about
  const crossed = [];
  const days = h.when.filter((x) => x.kind === 'day' && !x.loose);
  if (days.length && list[0] && !['back', 'away'].includes(list[0].date?.why))
    list = list.filter((c) => {
      const off = P.away.find((f) => f.who[0] === c.id && f.dates.some((d) => d.kind === 'range' && days.some((x) => x.from >= d.from && x.from <= d.to)));
      if (off) crossed.push({ id: c.id, f: off });
      return !off;
    });
  return { list, crossed };
}

// Can this covered person be worked out? null, or the words, the source and how many people they fit.
export function findClue(text, spans, me, title, P) {
  const h = hoodOf(text, spans, me, title, P.near);
  if (!h.mine.length) return null;
  const { list, crossed } = rank(h, P),
    top = list[0];
  if (!top || top.score < BAR) return null;
  const fits = list.filter((c) => c.score >= top.score * CLOSE),
    it = fits.find((c) => c.id === me);
  if (!it || it.near < NEAR || fits.length > 4) return null;
  const words = clueWords(it, h);
  if (!words.length) return null;
  return { who: me, by: 'code', words, item: it.f.item, quote: it.f.text.trim(), field: it.f.field, fits: fits.length, crossed: crossed.length && fits.length < 3 && crossed.some((c) => (list.length ? true : false)) ? crossed.length : 0, kind: it.date?.why || (it.why.includes('owner') ? 'owner' : 'words'), score: +it.score.toFixed(2) };
}

// A comment whose writer nobody named. Only a number comes back: never who, never where it was found.
export function findWriter(text, P) {
  const spans = [{ start: 0, end: 0, who: '?' }],
    h = hoodOf(text, spans, '?', '', P.near);
  // the whole comment is about its writer
  h.own = [[0, text.length]];
  h.ownText = text;
  h.ownWords = lowWords(text);
  tokens(text, []).forEach((x) => h.hood.set(x.t, { w: 1, at: [...(h.hood.get(x.t)?.w === 1 ? h.hood.get(x.t).at : []), x] }));
  const days = h.dates.filter((d) => d.kind === 'day');
  h.when = days.length ? days : h.when;
  h.vague = findDates(text, P.near).filter((d) => ['month', 'season', 'until'].includes(d.kind));
  const { list } = rank(h, P),
    top = list[0];
  if (!top || top.score < BAR + 0.25) return null;
  const fits = list.filter((c) => c.score >= top.score * CLOSE).length;
  if (fits > 4) return null;
  const words = clueWords(top, h);
  return words.length ? { fits, words, kind: top.date?.why || 'words' } : null;
}

// Groups so small that the group itself gives people away. Works on the text alone.
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, both: 2, all: 0, none: 0 };
const num = (x) => NUM[x.toLowerCase()] ?? Number(x);
export const SMALLEST = 5;
export function smallGroups(text) {
  const out = [];
  const put = (m, n, say) => !out.some((o) => m.index < o.end && o.start < m.index + m[0].length) && out.push({ start: m.index, end: m.index + m[0].length, text: m[0], fits: n, say });
  const N = '(\\d{1,3}|one|two|three|four|five|six|seven|eight|nine|ten)';
  for (const m of text.matchAll(new RegExp(`\\b(?:${N}|both|all|none)\\s+(?:out\\s+)?of\\s+(?:the|our|their)?\\s*${N}\\s+((?:[\\p{L}-]+\\s+){0,2}?(?:people|colleagues|members|staff|nurses?|buyers?|engineers?|agents?|teachers?|managers?|leads?|employees|teammates|of us|respondents|answers|women|men|\\p{L}+(?:ers|ors|ists|ants|ents|ians)))(?:\\s+(?:in|from|on|at)\\s+(?:the\\s+)?\\p{L}+)?`, 'giu'))) {
    const all = num(m[2]);
    if (all < SMALLEST) put(m, all, `The whole group is ${all} people.`);
  }
  for (const m of text.matchAll(/\b(?:the|our|their|its|your) (?:only|sole|single) (?!one\b|thing|way|reason|problem|time|day|exception|change|difference|option|question|part|place|point|other|comment|complaint|issue|solution|answer|person\b|good|bad)(?:female |male |senior |junior |part-time |full-time |night |day |shift |team )?[\p{L}-]+(?: (?:lead|manager|nurse|engineer|agent|buyer|driver|teacher|assistant|officer|partner|parent|technician|supervisor|speaker))?(?: (?:in|on|at|from) (?:the )?[\p{L}-]+)?/giu)) put(m, 1, '“Only” means one person.');
  for (const m of text.matchAll(/\b(?:one|the|a|our) of (?:the|our) (two|three|four|2|3|4) [\p{L}-]+(?: [\p{L}-]+)?/giu)) put(m, num(m[1]), `The whole group is ${num(m[1])} people.`);
  return out.sort((a, b) => a.start - b.start);
}

// Checks what the AI sent back. It only saw codes, so it can't know whose name is covered: a match only counts when both quotes are real and the code in the source is the person the author covered.
const flat = (t) => String(t ?? '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”«»]/g, '"').replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ').trim().replace(/^["'.,;:\s…]+|["'.,;:\s…]+$/g, '');
function locate(hay, needle) {
  // where the quote stands in the original text, although spaces and quote marks may differ
  const n = flat(needle);
  if (!n || n.length < 4) return null;
  const re = new RegExp(n.split(' ').map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’‘`]").replace(/"/g, '["“”«»]').replace(/-/g, '[-‐‑–—]')).join('\\s+'), 'i');
  const m = re.exec(hay);
  return m && { start: m.index, end: m.index + m[0].length };
}
const size = (t) => (flat(t).replace(/\[?\b(name \d+|p\d{2,4})\b\]?/g, ' ').match(/[\p{L}\p{N}]+/gu) || []).length;
export function checkMatches(list, { draft, notes, codes, covered, tried = {} }) {
  const kept = [],
    thrown = [],
    hints = [];
  for (const m of (Array.isArray(list) ? list : []).slice(0, 40)) {
    const n = Number(String(m?.about ?? '').replace(/\D/g, '')),
      who = covered[n],
      note = notes.get(String(m?.note ?? '').trim().replace(/^\[|\]$/g, ''));
    const at = locate(draft, m?.words),
      src = note !== undefined && locate(note, m?.source);
    // telling words that no work item matches: weaker, so they never open a bar
    if (/^(none|no|null|-)?$/i.test(String(m?.note ?? '').trim())) {
      if (who && at) hints.push({ who, at, softer: typeof m.softer === 'string' ? m.softer.slice(0, 200) : '' });
      else thrown.push(who ? 'Those words aren’t in your draft' : 'It isn’t about anybody you covered');
      continue;
    }
    const why = !who ? 'It isn’t about anybody you covered' : !at ? 'Those words aren’t in your draft' : note === undefined ? 'That work item wasn’t in the list' : !src ? 'The work item doesn’t say that' : (size(m.words) < 2 && flat(m.words).length < 5) || size(m.source) < 1 ? 'The quote was too short to check' : '';
    if (why) {
      thrown.push(why);
      continue;
    }
    const people = [...new Set((note.slice(src.start, src.end).match(/\bP\d{2,4}\b/g) || []).map((c) => codes[c]).filter(Boolean))];
    if (people.length === 1) (tried[who] ||= new Set()).add(people[0]);
    if (!people.length) thrown.push('There’s nobody in that quote');
    else if (!people.includes(who)) thrown.push('It pointed at the wrong person');
    else if (people.length > 4) thrown.push('It fits five people or more');
    else kept.push({ who, by: 'ai', at, src, note: String(m.note).trim().replace(/^\[|\]$/g, ''), fits: people.length, softer: typeof m.softer === 'string' ? m.softer.slice(0, 200) : '' });
  }
  // An answer that ties one covered person to four different people is guessing, and a guess that happens to be right must not count.
  const guess = (k) => (tried[k.who]?.size || 0) > 3;
  kept.filter(guess).forEach(() => thrown.push('It was guessing'));
  return { kept: kept.filter((k) => !guess(k)), thrown, hints };
}
export const debugRank = (text, spans, me, title, P) => rank(hoodOf(text, spans, me, title, P.near), P).list;

// The words of a draft worth searching Jira for: long, uncommon and not a name.
export function rareWords(text, spans = []) {
  const seen = new Map();
  for (const x of tokens(text, spans)) {
    const w = text.slice(x.i, x.j).replace(/['’]s?$/, '');
    if (w.length < 4 || DULL_STEMS.has(x.t) || seen.has(x.t)) continue;
    seen.set(x.t, w);
  }
  return [...seen.values()].sort((a, b) => b.length + (/^\p{Lu}/u.test(b) ? 4 : 0) - a.length - (/^\p{Lu}/u.test(a) ? 4 : 0)).slice(0, 12);
}
