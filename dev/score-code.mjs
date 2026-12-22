// Plain code alone against a test company: node dev/score-code.mjs file.json [-v]
import { company } from './data.mjs';
import { nameIndex, findNames } from '../src/names.js';
import { prepare, findClue, useIndex } from '../src/clues.js';
import { dayOf } from '../src/dates.js';
useIndex(nameIndex);
const v = process.argv.includes('-v');
for (const f of process.argv.slice(2).filter((x) => x.endsWith('.json'))) {
  const c = company(f), nameOf = (id) => c.people.find((p) => p.id === id)?.name;
  const P = prepare(c.items, c.people, { near: dayOf(c.near), nameOf }), ix = nameIndex(c.people);
  let hit = 0, pair = 0, miss = [], alarm = [], n = 0, no = 0, lost = [];
  for (const d of c.drafts) {
    const spans = findNames(d.text, ix).filter((x) => x.ids.length).map((x) => ({ ...x, who: x.ids[0] }));
    for (const p of d.people) {
      if (!spans.some((s) => s.ids.includes(p.id))) lost.push(d.id + nameOf(p.id));
      const r = findClue(d.text, spans, p.id, d.title, P);
      if (v) console.log(d.id, nameOf(p.id), p.findable ? 'CLUE ' + (p.item || '') : 'none', r ? `=> ${r.fits} ${r.item} ${r.score} ${r.kind} [${r.words.map((w) => w.text).join(' | ')}] <- ${r.quote.slice(0, 110)}` : '=> closed');
      if (p.findable) (n++, r ? (r.fits === 1 ? hit++ : pair++) : miss.push(d.id + '/' + nameOf(p.id)));
      else (no++, r && alarm.push(d.id + '/' + nameOf(p.id)));
    }
  }
  console.log(`${f.split('/').pop()}: ${n} with a clue: ${hit} worked out, ${pair} narrowed to 2-4, ${miss.length} missed. ${no} without: ${alarm.length} false alarms ${alarm.join(', ')}. Names not found: ${lost.length} ${lost}`);
}
