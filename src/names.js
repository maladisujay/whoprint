// Finds every way a person's name is written, so it can be covered and never reaches the AI. No AI here.

// Letters without accents, with a way back to where each letter stood in the original text.
const LETTERS = { ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', æ: 'ae', œ: 'oe', ß: 'ss', ı: 'i', ħ: 'h' };
export function fold(text) {
  let s = '';
  const at = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i].normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    for (const x of LETTERS[c] ?? c) {
      s += x;
      at.push(i);
    }
  }
  at.push(text.length);
  return { s, at };
}
export const plain = (t) => fold(String(t)).s;
const wordsOf = (t) => plain(t).match(/[\p{L}\p{N}]+/gu) || [];

// Names that are also ordinary words. They only count with a capital letter, and never as a month.
const ALSO_WORDS = new Set(
  'grace mark may will rose hope faith joy art bill rob sue pat dawn summer april june august jack frank chase grant drew ray gene dean page miles rich guy victor olive lily daisy ivy violet ruby amber pearl iris heather holly robin jay dale glen cliff lance chip buddy young long king white brown green black gray grey day price bell stone wood woods field fields hill rice lane park parks banks marsh best love power powers an so do to in my he no la le de min sun son van bo li hand cook baker carter fisher hunter mason porter taylor smith turner walker weaver bishop chance charity crystal destiny ginger harmony mercy patience prudence serenity star sky winter wade trip penny major melody norm reed rod skip van wally ward west north east case cash cross drake early noble rush sharp short small strong swift wise law sage angel christian jean kit kay bay bush church court ford forest house knight lord moon poole rivers root sands shore snow spring steel street wells world worth new man chan ho hu she you me it is as at be by go if of on or up us we hi low may bird fox wolf lamb pike salmon berry cherry clay bond booth burns butcher campus chambers coin cotton crane dear diamond duke fair farmer flowers foot french gates gold good hardy head holiday hood hook hope horn humble ice jewel judge key kid kind lake leaf light lock lucky marks may mills moody nice page paris peace pepper piper plant pool pope pray prince queen rain read rest ridge ring rock roman rowing sailor savage seal sell sergeant shade shepherd silver singer sparks speed spice steed still storm summers sweet temple thorn tower town trees tucker valentine vine wall waters weeks wild wilder wing winters'.split(' '),
);
const MONTHS = new Set(['may', 'april', 'june', 'august', 'summer', 'winter', 'spring']);
const NICK = `alex:alexander alexandra alejandro|andy:andrew andreas|barb:barbara|ben:benjamin benedict|beth:elizabeth bethany|bill:william|billy:william|bob:robert|bobby:robert|cathy:catherine|charlie:charles charlotte|chris:christopher christine christina christian|cindy:cynthia|dan:daniel|danny:daniel|dave:david|deb:deborah|debbie:deborah|dick:richard|don:donald|ed:edward edmund|eddie:edward|fred:frederick frederik|gabe:gabriel|greg:gregory|hank:henry|harry:harold henry harrison|jack:john|jake:jacob|jen:jennifer|jenny:jennifer|jess:jessica|jim:james|jimmy:james|joe:joseph|joey:joseph|jon:jonathan|josh:joshua|kate:katherine catherine kathleen|kathy:katherine kathleen|katie:katherine|ken:kenneth|kim:kimberly|larry:lawrence|leo:leonard leonardo|liz:elizabeth|lizzie:elizabeth|lou:louis louise|maggie:margaret|mandy:amanda|matt:matthew matthias|mattie:matthew|max:maximilian maxwell|meg:margaret megan|mike:michael mikhail miguel|mickey:michael|nat:nathaniel natalie natasha|nate:nathan nathaniel|nick:nicholas nicolas nikolai nikos|pat:patrick patricia|pete:peter|phil:philip phillip|rafa:rafael|ray:raymond|rick:richard|rob:robert|robbie:robert|ron:ronald|sam:samuel samantha|sandy:sandra alexandra|sasha:alexander alexandra oleksandr aleksandr|steve:steven stephen|sue:susan|ted:theodore edward|terry:terence theresa|theo:theodore|tim:timothy|toby:tobias|tom:thomas tomasz tomas|tommy:thomas|tony:anthony antonio|val:valerie valentina|vicky:victoria|will:william|zach:zachary`
  .split('|')
  .map((x) => x.split(':'));
const nicksFor = (first) => NICK.filter(([, long]) => long.split(' ').includes(first)).map(([n]) => n);
const PARTICLES = new Set(['de', 'da', 'do', 'dos', 'del', 'della', 'di', 'van', 'von', 'der', 'den', 'la', 'le', 'el', 'al', 'bin', 'ibn', 'ter', 'ten', 'du', 'st']);
const TITLES = new Set(['dr', 'mr', 'mrs', 'ms', 'mx', 'miss', 'prof', 'sir', 'nurse', 'jr', 'sr', 'phd', 'md']);
const NOT_INITIALS = new Set('hr it pr qa uk us eu am pm tv pc id ok cv md vp ai ui ux api er mr dr st nd rd th vs ad bc co gp ma ba bs ms pa pe la ny dc ca tx sa sla kpi faq pdf url sql css csv eta fyi tbd wip poc roi crm erp icu mri'.split(' '));

// One look-up table for all people, so a thousand names cost no more per text than ten.
export function nameIndex(people, { initialsFor = [] } = {}) {
  const byWord = new Map(),
    locals = new Map(),
    ids = new Map(people.map((p) => [p.id, p]));
  const add = (tokens, id, kind) => {
    if (!tokens.length || !tokens[0]) return;
    const list = byWord.get(tokens[0]) || byWord.set(tokens[0], []).get(tokens[0]);
    list.push({ tokens, id, kind });
  };
  const mail = (local, id) => {
    if (local) (locals.get(local) || locals.set(local, new Set()).get(local)).add(id);
  };
  for (const p of people) {
    const raw = String(p.name || '').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').trim();
    const flipped = /^([^,]+),\s*(.+)$/.exec(raw),
      parts = (flipped ? `${flipped[2]} ${flipped[1]}` : raw).split(/\s+/).filter((x) => wordsOf(x).length && !TITLES.has(wordsOf(x)[0]));
    if (!parts.length) continue;
    let cut = parts.length - 1;
    while (cut > 1 && PARTICLES.has(plain(parts[cut - 1]))) cut--;
    const first = wordsOf(parts[0]),
      last = parts.length > 1 ? parts.slice(cut).flatMap(wordsOf) : [],
      mid = parts.slice(1, cut).flatMap(wordsOf),
      core = last.filter((x) => !PARTICLES.has(x)),
      a = first[0]?.[0],
      z = core[0]?.[0];
    add([...first, ...mid, ...last], p.id, 'full');
    if (last.length) {
      if (mid.length) (add([...first, ...last], p.id, 'full'), add([...first, ...mid], p.id, 'full'));
      add([...last, ...first], p.id, 'flip');
      if (last.length > 1) (add([last.join('')], p.id, 'last'), add([...first, last.join('')], p.id, 'full'));
      add([a, ...last], p.id, 'initial-last');
      if (mid.length) add([a, mid[0][0], ...last], p.id, 'initial-last');
      add([...first, z], p.id, 'first-initial');
      add(last, p.id, 'last');
      if (core.length && core.length < last.length) add(core, p.id, 'last');
      if (core.length > 1) core.forEach((x) => x.length > 2 && add([x], p.id, 'part'));
      add([first.join('') + last.join('')], p.id, 'full');
      add([a, z], p.id, 'initials');
      if (initialsFor.includes(p.id)) add([a + z], p.id, 'letters');
      if (first.length > 1) {
        add([first.map((x) => x[0]).join('') + z], p.id, 'letters');
        add([...first.map((x) => x[0]), z], p.id, 'initials');
      }
      for (const f of [first.join(''), a, first[0]])
        for (const l of [last.join(''), core.join(''), core[core.length - 1]])
          for (const s of [f + l, l + f]) mail(s, p.id);
      mail(first.join('') + z, p.id);
      mail(last.join(''), p.id);
    }
    add(first, p.id, 'first');
    if (first.length > 1) (add([first.join('')], p.id, 'first'), add([first[0]], p.id, 'part'));
    mid.forEach((x) => x.length > 2 && add([x], p.id, 'part'));
    mail(first.join(''), p.id);
    for (const n of nicksFor(first.join(''))) {
      add([n], p.id, 'nick');
      if (last.length) (add([n, ...last], p.id, 'full'), add([n, z], p.id, 'first-initial'), mail(n + last.join(''), p.id));
    }
    for (const n of p.also || []) add(wordsOf(n), p.id, 'full');
    if (p.email) mail(plain(p.email).split('@')[0].replace(/[^a-z0-9]/g, ''), p.id);
  }
  return { byWord, locals, ids };
}

const RANK = { full: 9, flip: 9, 'initial-last': 8, 'first-initial': 7, first: 6, last: 6, nick: 4, part: 4, initials: 3, letters: 2 };
const upper = (c) => c !== c.toLowerCase();

// Every place in the text where one of these people is named: [{ start, end, ids, kind, unsure }].
export function findNames(text, index) {
  text = String(text ?? '');
  const { s, at } = fold(text),
    out = [],
    toks = [...s.matchAll(/[\p{L}\p{N}]+/gu)].map((m) => ({ w: m[0], i: m.index, j: m.index + m[0].length }));
  // email addresses and @handles first, because a name inside them is still a name
  for (const m of text.matchAll(/@?[\p{L}\p{N}._%+-]*[\p{L}\p{N}](?:@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+)?/gu)) {
    const mail = m[0].indexOf('@', 1) > 0,
      handle = m[0][0] === '@' && !mail;
    if (!mail && !handle && !/[._]/.test(m[0])) continue;
    const local = plain(handle ? m[0].slice(1) : m[0].split('@')[0]).replace(/[^a-z0-9]/g, '').replace(/\d+$/, '');
    const hit = index.locals.get(local);
    if (hit) out.push({ start: m.index, end: m.index + m[0].length, ids: [...hit], kind: mail ? 'email' : 'handle', rank: 10 });
    else if (mail) {
      // an address with a longer form of the name, such as yuki.k.tanabe@
      const bits = wordsOf(m[0].split('@')[0]),
        who = new Set();
      for (const b of bits) for (const v of index.byWord.get(b) || []) if (v.tokens.length === 1 && ['last', 'first'].includes(v.kind) && b.length > 2) who.add(v.id);
      if (who.size) out.push({ start: m.index, end: m.index + m[0].length, ids: [...who], kind: 'email', rank: 10 });
      else out.push({ start: m.index, end: m.index + m[0].length, ids: [], kind: 'email', rank: 1 });
    }
  }
  for (let t = 0; t < toks.length; t++) {
    for (const v of index.byWord.get(toks[t].w) || []) {
      const n = v.tokens.length;
      let ok = t + n <= toks.length;
      for (let k = 1; ok && k < n; k++) {
        const gap = s.slice(toks[t + k - 1].j, toks[t + k].i);
        ok = toks[t + k].w === v.tokens[k] && gap.length <= 3 && !/\n/.test(gap) && (v.kind === 'flip' ? /^(\s*,\s*|\s+|[-_.])$/ : v.kind === 'full' ? /^(\s+|\s*[-‐‑–_'’]\s*|\.)$/ : /^[\s.\-‐‑–_'’]*$/).test(gap);
      }
      if (!ok) continue;
      const start = at[toks[t].i],
        endTok = toks[t + n - 1];
      let end = at[endTok.j - 1] + 1;
      while (end < text.length && /\p{M}/u.test(text[end])) end++;
      const orig = text.slice(start, end),
        caps = upper(orig[0]),
        w = v.tokens.join('');
      let unsure = false;
      if ((v.kind === 'full' || v.kind === 'flip') && n > 1) {
        // "will hope" could be two ordinary words
        if (!caps && v.tokens.every((x) => ALSO_WORDS.has(x))) continue;
      } else if (v.kind === 'initial-last' || v.kind === 'first-initial') {
        const one = v.kind === 'initial-last' ? orig[0] : orig[orig.length - 1];
        if (!upper(one)) continue;
        if (v.kind === 'initial-last' && !upper(text[at[toks[t + n - v.tokens.length + 1].i]]) && ALSO_WORDS.has(v.tokens[1])) continue;
        if (v.kind === 'first-initial') {
          if (!caps) continue;
          if (text[end] === '.' ) end++;
          else if (one === 'I' || one === 'A') continue; // "Grace I think"
        }
      } else if (v.kind === 'initials') {
        if (!/^(\p{Lu}\.[\s-]?)+\p{Lu}$/u.test(orig)) continue;
        if (text[end] === '.') end++;
        if (/^\s*\p{Lu}\p{Ll}/u.test(text.slice(end)) && !/\.$/.test(text.slice(start, end))) continue;
      } else if (v.kind === 'letters') {
        if (orig !== orig.toUpperCase() || NOT_INITIALS.has(w)) continue;
        unsure = true;
      } else {
        const word = ALSO_WORDS.has(w) || w.length < 3;
        if (word) {
          if (!caps) continue;
          const before = text.slice(Math.max(0, start - 14), start),
            after = text.slice(end, end + 8);
          if (MONTHS.has(w) && (/(\d(st|nd|rd|th)?|\b(in|of|by|until|since|from|to|early|late|mid|every|last|next|this|during|and|or))[\s-]*$/i.test(before) || /^\s*(\d|,?\s*20\d\d|and\s+(june|july|april))/i.test(after))) continue;
          unsure = /(^|[.!?:\n•*-]\s*|["“(]\s*)$/.test(before);
          // "Grace asked" or "Will's desk" at the start of a sentence is a person after all
          if (unsure && /^(['’]s\b|\s+(was|is|has|had|said|asked|told|wrote|took|called|went|came|did|and\s+\p{Lu}))/u.test(text.slice(end, end + 24))) unsure = false;
        } else if (!caps && w.length < 4) continue;
        if (v.kind === 'part' || (v.kind === 'nick' && !caps)) unsure = true;
      }
      out.push({ start, end, ids: [v.id], kind: v.kind, unsure, rank: RANK[v.kind] });
    }
  }
  // the longest name wins, and two people who fit the same words stay together as "one of these"
  out.sort((a, b) => b.end - b.start - (a.end - a.start) || b.rank - a.rank || a.start - b.start);
  const taken = [];
  for (const x of out) {
    const same = taken.find((y) => y.start === x.start && y.end === x.end);
    if (same) {
      if (same.rank - x.rank < 2 || !same.ids.length) same.ids = [...new Set([...same.ids, ...x.ids])];
      continue;
    }
    if (!taken.some((y) => x.start < y.end && y.start < x.end)) taken.push({ ...x });
  }
  taken.sort((a, b) => a.start - b.start);
  // "Sam" alone means the Sam whose full name also stands in this text
  const sure = new Set(taken.filter((x) => x.ids.length === 1 && ['full', 'flip', 'email', 'initial-last', 'first-initial', 'handle'].includes(x.kind)).flatMap((x) => x.ids));
  for (const x of taken) if (x.ids.length > 1) {
    const only = x.ids.filter((i) => sure.has(i));
    if (only.length === 1) x.ids = only;
  }
  return taken.map(({ rank, unsure, ...x }) => (unsure ? { ...x, unsure } : x));
}

// Puts a code where each name stood.
export function mask(text, spans, codeFor) {
  let out = '',
    i = 0;
  for (const x of spans) {
    out += text.slice(i, x.start) + codeFor(x);
    i = x.end;
  }
  return out + text.slice(i);
}

// Words that look like a name of somebody the app doesn't know, so the author can cover them too.
const FIRST = new Set('aaron adam ahmed aisha alan alex alice amanda amy ana andrea andrew angela anna anne anthony antonio arjun ashley barbara ben brian carlos carol catherine charles chris christina claire daniel dana david deborah diana diego donna edward elena elizabeth emily emma eric fatima felix fiona gary george hannah hassan helen henry ian ibrahim isabel jacob james jane jason jennifer jessica john jonathan jose joseph joshua juan julia karen kate katherine kevin laura leila linda lisa lucas lucy luis maria marie martin mary matthew maya mehmet melissa michael michelle miguel mohamed monica nancy natalie nathan nicole nina noah oliver olga omar oscar pablo patricia paul peter philip rachel rebecca richard robert rosa ryan samir samuel sandra sara sarah sean sofia sophie stephen steven susan thomas timothy tina tom tyler valeria vanessa victoria vincent walter wendy william yusuf zoe'.split(' '));
export function maybeNames(text, spans) {
  const out = [],
    re = /(?<!\p{L})(?:(Mr|Mrs|Ms|Mx|Dr|Prof|Nurse)\.?\s+)?(\p{Lu}[\p{L}'’-]+)(\s+\p{Lu}[\p{L}'’-]+)?/gu;
  text = String(text);
  for (let m; (m = re.exec(text)); ) {
    // "Then Dana Fox": when the first word is no name, the next one may be
    if (!m[1] && m[3] && !FIRST.has(plain(m[2]))) re.lastIndex = m.index + m[2].length;
    const from = m.index + (m[1] ? m[0].length - (m[2] + (m[3] || '')).length : 0);
    if (!m[1] && !FIRST.has(plain(m[2]))) continue;
    const end = m.index + m[0].length;
    if (spans.some((s) => s.start < end && from < s.end)) continue;
    out.push({ start: from, end, text: text.slice(from, end) });
  }
  return out;
}
