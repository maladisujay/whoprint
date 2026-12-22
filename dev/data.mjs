// Turns a test company into what the app works with.
import { readFileSync } from 'node:fs';
export function company(file) {
  const s = JSON.parse(readFileSync(file, 'utf8'));
  if (s.items[0].id) {
    // the first, older test company: notes without keys, drafts with [NAME 1]
    const id = Object.fromEntries(s.people.map((p, i) => [p.name, 'u' + (i + 1)]));
    const people = s.people.map((p, i) => ({ id: 'u' + (i + 1), ...p }));
    const items = s.items.map((n) => {
      const own = /^([A-Z]+-\d+) (.*?)\. Owner: (.*?)\. (?:Due: (.*?)\. )?(.*)$/.exec(n.text);
      return own ? { key: own[1], old: n.id, summary: own[2], assignee: id[own[3]], text: (own[4] ? `Due ${own[4]}. ` : '') + own[5], created: '2026-10-01', comments: [] } : { key: 'OLD-' + n.id.slice(1), old: n.id, summary: n.text.split('. ')[0], text: n.text.split('. ').slice(1).join('. '), created: '2026-10-01', comments: [] };
    });
    const drafts = s.drafts.map((d) => ({ id: d.id, title: d.title, text: d.text.replace(/\[NAME (\d)\]/g, (_, k) => d.answers[k]), people: Object.entries(d.answers).map(([k, n]) => ({ id: id[n], findable: d.findable[k] })) }));
    return { people, items, drafts, near: '2026-10-15' };
  }
  return { ...s, near: s.items.map((i) => i.created).sort().at(-1) };
}
