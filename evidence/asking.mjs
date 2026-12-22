// What happens when you simply ask an AI "is this anonymous?", with the names covered and nothing else to go on.
import { readFileSync } from 'node:fs';
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), said = read('./run/just-asking.json');
let hit = 0, n = 0, alarm = 0, m = 0;
for (const f of ['hospital', 'software', 'hotel', 'school']) {
  const c = read(`./companies/${f}.json`), store = new Map(read(`./run/${f}/store.json`)), ids = read(`./run/${f}/ids.json`);
  for (const d of c.drafts) store.get('check:test:' + ids[d.id]).ai.order.forEach((who, i) => {
    const p = d.people.find((x) => x.id === who), yes = said[f][d.id]?.[i + 1]?.can_be_worked_out;
    if (!p) return;
    if (p.findable) (n++, yes && hit++);
    else (m++, yes && alarm++);
  });
}
console.log(`Simply asking an AI: says yes for ${hit} of ${n} people with a clue, and for ${alarm} of ${m} without one. It can't say where the clue is.`);
