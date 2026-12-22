// Builds src/samples-data.js, the invented company every sample uses, from the first test company.
import { writeFileSync } from 'node:fs';
import { company } from './data.mjs';
const c = company(process.argv[2]);
const KEY = { i01: ['HR-14', 'September leave'], i02: ['HR-15', 'October leave'], i03: ['HR-16', 'November leave'], i04: ['HR-21', 'New in Support from 5 October'], i05: ['HR-9', 'Moving to Engineering on 1 July'], i07: ['PUR-51', 'Purchasing meeting, 7 September'], i08: ['WH-30', 'Shift leads in October'], i09: ['SUP-420', 'Shop visits in August'], i10: ['WH-12', 'Forklift certificates'], i12: ['PUR-55', 'Purchasing meeting, 19 October'], i13: ['HR-17', 'Safe lifting course, 22 September'], i14: ['HR-24', 'Customer call course, 12 November'], i15: ['HR-20', 'Autumn staff survey'], i17: ['WH-1', 'How the Warehouse works'], i18: ['SUP-1', 'How Support works'], i19: ['FS-1', 'How Engineering works'], i23: ['OPS-70', 'Company meeting, 30 September'], i24: ['SUP-448', 'Support weekly, 2 November'], i26: ['WH-27', 'Warehouse weekly, 28 September'], i27: ['OPS-75', 'Fire drill on 14 October'], i28: ['WH-22', 'How to book a parcel pickup'], i30: ['OPS-81', 'Quiz evening on 20 November'] };
const TYPE = { HR: 'People', WH: 'Warehouse', SUP: 'Support', PUR: 'Purchasing', FS: 'Engineering', OPS: 'Office' };
const raw = Object.fromEntries((await import(process.argv[2], { with: { type: 'json' } })).default.items.map((x) => [x.id, x.text]));
const items = c.items.map((i) => {
  const k = KEY[i.old];
  const key = k ? k[0] : i.key;
  return { key, type: TYPE[key.split('-')[0]], summary: k ? k[1] : i.summary, assignee: i.assignee || null, text: k ? raw[i.old] : i.text, created: i.created, comments: [] };
});
const sup = items.find((i) => i.key === 'SUP-441');
sup.comments = [{ by: 'u14', text: 'Between us: the crate was already cracked when it left Dock B. We should not say that until the insurance has answered.', public: false }];
writeFileSync(new URL('../src/samples-data.js', import.meta.url), `// An invented company with 24 people and ${items.length} work items. Nobody in it is real.\nexport const people = ${JSON.stringify(c.people.map(({ id, name, team, role }) => ({ id, name, team, role })), null, 1)};\nexport const items = ${JSON.stringify(items, null, 1)};\n`);
