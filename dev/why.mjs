import { company } from './data.mjs';
import { nameIndex, findNames } from '../src/names.js';
import { prepare, debugRank, useIndex } from '../src/clues.js';
import { dayOf } from '../src/dates.js';
useIndex(nameIndex);
const c = company(process.argv[2]), nameOf = (id) => c.people.find((p) => p.id === id)?.name;
const P = prepare(c.items, c.people, { near: dayOf(c.near), nameOf }), ix = nameIndex(c.people);
for (const d of c.drafts) { const spans = findNames(d.text, ix).filter((x) => x.ids.length).map((x) => ({ ...x, who: x.ids[0] }));
  for (const p of d.people) { const l = debugRank(d.text, spans, p.id, d.title, P); console.log(`${d.id} ${nameOf(p.id)} ${p.findable ? 'CLUE ' + (p.words || '') + ' | ' + (p.item||'') + ' ' + (p.quote||'') : 'none'}`);
   for (const x of l.slice(0, 3)) console.log(`   ${x.id === p.id ? '*' : ' '} ${nameOf(x.id)} ${x.score.toFixed(2)}/${x.near.toFixed(2)} ${x.f.item} ${x.f.field} ${x.date?.why || ''} ${x.hits.filter(h=>h.v>.1).map((h) => h.t + h.v.toFixed(2)).join(' ')}`); const me=l.find(x=>x.id===p.id); if(me&&!l.slice(0,3).includes(me)) console.log(`   * ${me.score.toFixed(2)} ${me.f.item}`)} }
