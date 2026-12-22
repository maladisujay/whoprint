// Writes exactly what Rovo would get for every text of a test company, and scores what comes back.
// node dev/payloads.mjs make file.json folder   |   node dev/payloads.mjs score file.json folder
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { company } from './data.mjs';
import { makeService } from '../src/service.js';
const [what, file, dir] = process.argv.slice(2), c = company(file);
mkdirSync(dir, { recursive: true });
const saved = new Map(what === 'score' ? JSON.parse(readFileSync(`${dir}/store.json`, 'utf8')) : []);
const store = { get: async (k) => structuredClone(saved.get(k)), set: async (k, v) => void saved.set(k, structuredClone(v)), del: async (k) => void saved.delete(k), list: async () => [] };
const people = c.people.map(({ id, name }) => ({ id, name })), jira = { people: async () => people, items: async () => ({ items: c.items, people: [], more: false, total: c.items.length }) };
const s = makeService({ store, jira, now: () => new Date(c.near + 'T12:00:00Z'), me: 'test' });
if (what === 'make') {
  const ids = {};
  for (const d of c.drafts) {
    const v = await s.check({ title: d.title, text: d.text });
    const g = await s.agentGet({ check: v.id });
    ids[d.id] = v.id;
    writeFileSync(`${dir}/${d.id}.json`, JSON.stringify(g, null, 1));
    writeFileSync(`${dir}/${d.id}-alone.txt`, g.draft);
  }
  writeFileSync(`${dir}/ids.json`, JSON.stringify(ids));
  writeFileSync(`${dir}/store.json`, JSON.stringify([...saved]));
  console.log(file.split('/').pop(), 'ready', c.drafts.length);
} else if (what === 'soften') {
  // takes the app's own softer words for every clue, checks again, and writes what Rovo would get for a second look
  const from = new Map(JSON.parse(readFileSync(`${process.argv[5]}/store.json`, 'utf8'))), ids = JSON.parse(readFileSync(`${process.argv[5]}/ids.json`, 'utf8')), next = {};
  for (const [k, v] of from) saved.set(k, v);
  let opened = 0, shut = 0;
  for (const d of c.drafts) {
    await s.agentSave({ check: ids[d.id], matches: readFileSync(`${process.argv[5]}/${d.id}-answer.json`, 'utf8') });
    let v = await s.open({ id: ids[d.id] });
    const n = v.result.people.filter((p) => p.open).length;
    for (let k = 0; k < 16; k++) {
      const w = v.result.people.filter((p) => p.open).flatMap((p) => p.words)[0];
      if (!w) break;
      const e = w.softer || { start: w.start, end: w.end, put: '' };
      v = await s.check({ id: v.id, title: v.title, text: v.text.slice(0, e.start) + e.put + v.text.slice(e.end) });
    }
    (opened += n, shut += n - v.result.people.filter((p) => p.open).length);
    const g = await s.agentGet({ check: v.id });
    writeFileSync(`${dir}/${d.id}.json`, JSON.stringify(g, null, 1));
    next[d.id] = v.id;
  }
  writeFileSync(`${dir}/ids.json`, JSON.stringify(next));
  writeFileSync(`${dir}/store.json`, JSON.stringify([...saved]));
  console.log(`${file.split('/').pop()}: ${opened} bars open, ${shut} closed after the softer words`);
} else {
  const ids = JSON.parse(readFileSync(`${dir}/ids.json`, 'utf8'));
  const n = { clue: 0, code1: 0, code2: 0, both1: 0, both2: 0, missed: [], none: 0, alarmCode: [], alarmBoth: [], thrown: 0 };
  // with "answered", only the texts an AI has answered, and only people whose full name is unique (for others the app asks who is meant)
  const some = process.argv.includes('answered'), twice = (id) => some && c.people.filter((p) => p.name === c.people.find((q) => q.id === id).name).length > 1;
  let hint = 0;
  for (const d of c.drafts.filter((d) => !some || existsSync(`${dir}/${d.id}-answer.json`))) {
    const a = await s.open({ id: ids[d.id] }), f = `${dir}/${d.id}-answer.json`;
    if (existsSync(f)) { const r = await s.agentSave({ check: ids[d.id], matches: readFileSync(f, 'utf8') }); if (!r.saved) console.log(d.id, r); }
    const b = existsSync(f) ? await s.open({ id: ids[d.id] }) : a;
    n.thrown += b.result.thrown?.length || 0;
    for (const p of d.people.filter((p) => !twice(p.id))) {
      const x = a.result.people.find((y) => y.id === p.id), y = b.result.people.find((z) => z.id === p.id), name = d.id + '/' + c.people.find((q) => q.id === p.id).name;
      if (p.findable) (n.clue++, x?.open && (x.fits === 1 ? n.code1++ : n.code2++), y?.open ? (y.fits === 1 ? n.both1++ : n.both2++) : n.missed.push(name));
      else (n.none++, y?.hint && hint++, x?.open && n.alarmCode.push(name), y?.open && n.alarmBoth.push(name));
    }
  }
  console.log(`${file.split('/').pop()}: ${n.clue} people with a clue. Code alone: ${n.code1} worked out + ${n.code2} narrowed. Code and AI: ${n.both1} + ${n.both2}, missed ${n.missed.length} (${n.missed.join(', ')}). ${n.none} without a clue: false alarms code ${n.alarmCode.length}, with AI ${n.alarmBoth.length} (${n.alarmBoth.join(', ')}). Matches thrown out: ${n.thrown}. Without a clue but marked as telling words: ${hint}`);
}

