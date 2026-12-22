// Everything the app reads from Jira, always as the signed-in person. It never writes.
import { Oops } from './oops.js';

const DAY = 864e5;
// Jira's rich text as plain text. A mention becomes the person's name, so it gets covered like any other name.
export const words = (n) => {
  if (!n) return '';
  if (typeof n === 'string') return n;
  if (n.type === 'text') return n.text || '';
  if (n.type === 'hardBreak') return '\n';
  if (n.type === 'mention') return String(n.attrs?.text || '').replace(/^@/, '') || 'someone';
  if (n.type === 'date') return n.attrs?.timestamp ? new Date(Number(n.attrs.timestamp)).toISOString().slice(0, 10) : '';
  if (n.type === 'emoji' || n.type === 'media') return '';
  const s = (n.content || []).map(words).join(n.type === 'tableRow' ? ' ' : '');
  return ['paragraph', 'heading', 'listItem', 'tableRow', 'codeBlock', 'blockquote'].includes(n.type) ? s.replace(/\n+$/, '') + '\n' : s;
};
export const person = (u) => (u?.accountId && u.accountType !== 'app' ? { id: u.accountId, name: u.displayName || 'Someone', email: u.emailAddress, customer: u.accountType === 'customer' || undefined } : null);
const mentions = (n, out = []) => {
  if (n?.type === 'mention' && n.attrs?.id && n.attrs.text) out.push({ id: n.attrs.id, name: n.attrs.text.replace(/^@/, '') });
  (n?.content || []).forEach((c) => mentions(c, out));
  return out;
};
const AGAIN = new Set([429, 500, 502, 503, 504]),
  BUSY = 'Jira is too busy to answer right now. Your text is still here. Try again in a minute.';
export const quote = (t) => `"\\"${String(t).replace(/[^\p{L}\p{N}\s.'-]/gu, ' ').replace(/\s+/g, ' ').trim()}\\""`;
const FIELDS = 'summary,description,assignee,reporter,comment,duedate,created,issuetype,project';
const KEY = /^[A-Z][A-Z0-9_]+-\d+$/;

export function toItem(i) {
  const f = i.fields || {},
    comments = f.comment?.comments || [],
    people = [f.assignee, f.reporter, ...comments.map((c) => c.author)].map(person).filter(Boolean);
  return {
    item: {
      key: i.key,
      type: f.issuetype?.name || 'Work item',
      summary: f.summary || '',
      text: words(f.description).trim().slice(0, 6000),
      assignee: person(f.assignee)?.id || null,
      reporter: person(f.reporter)?.id || null,
      due: f.duedate || null,
      created: (f.created || '').slice(0, 10),
      comments: comments.slice(-30).map((c) => ({ by: person(c.author)?.id || null, text: words(c.body).trim().slice(0, 1500), public: f.project?.projectTypeKey === 'service_desk' && c.jsdPublic !== false })),
    },
    people: [...people, ...mentions(f.description), ...comments.flatMap((c) => mentions(c.body))],
  };
}

export function makeJira({ ask, route, now = () => Date.now(), wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  // When Jira is busy, it waits as long as Jira asks for, up to 4 seconds, and tries twice more. Then it says so.
  async function get(url, opts) {
    for (let k = 0; ; k++) {
      let r = null;
      try {
        r = await ask(url, opts);
      } catch (e) {
        if (e?.name === 'NEEDS_AUTHENTICATION_ERR') throw e;
        if (k >= 2) throw new Oops(BUSY);
      }
      if (r && !AGAIN.has(r.status)) return r;
      if (k >= 2) throw new Oops(BUSY);
      const said = Number(r?.headers?.get?.('retry-after')) * 1000;
      await wait(Math.min(4000, said > 0 ? said : 400 * 3 ** k));
    }
  }
  const search = async (jql, max = 100) => {
    const r = await get(route`/rest/api/3/search/jql?jql=${jql}&fields=${FIELDS}&maxResults=${max}`);
    if (!r.ok) return { issues: [], more: false, failed: true };
    const b = await r.json();
    return { issues: b.issues || [], more: !!b.nextPageToken || b.isLast === false };
  };
  return {
    // Everyone Jira lets you see. Null when the app or you may not read users: then names come from the work items.
    async people() {
      const out = [];
      for (let at = 0; at < 5000; at += 1000) {
        const r = await get(route`/rest/api/3/users/search?startAt=${at}&maxResults=1000`);
        if (!r.ok) return null;
        const page = await r.json();
        page.filter((u) => u.accountType === 'atlassian' && u.active !== false).forEach((u) => out.push(person(u)));
        if (page.length < 1000) break;
      }
      return out.length ? out : null;
    },
    // The work items worth reading: those of the people you covered, those with the rare words of your draft, and leave and shift plans.
    async items({ ids = [], names = [], rare = [] }) {
      const safe = ids.filter((x) => /^[\w:-]+$/.test(x)).slice(0, 20),
        year = 'updated >= -400d',
        ask1 = [];
      if (safe.length) ask1.push(`(assignee in (${safe.map((x) => `"${x}"`).join(',')}) OR reporter in (${safe.map((x) => `"${x}"`).join(',')})) AND ${year} ORDER BY updated DESC`);
      if (names.length) ask1.push(`(${names.slice(0, 16).map((n) => `text ~ ${quote(n)}`).join(' OR ')}) AND ${year} ORDER BY updated DESC`);
      if (rare.length) ask1.push(`(${rare.slice(0, 12).map((n) => `text ~ ${quote(n)}`).join(' OR ')}) AND ${year} ORDER BY updated DESC`);
      ask1.push(`(${['leave', 'holiday', 'vacation', 'absence', 'rota', 'roster', 'shift', 'on-call', 'schedule', 'calendar'].map((n) => `summary ~ ${quote(n)}`).join(' OR ')}) AND ${year} ORDER BY updated DESC`);
      ask1.push(`${year} ORDER BY updated DESC`);
      const got = await Promise.all(ask1.map((q) => search(q)));
      if (got.every((g) => g.failed)) throw new Oops('Jira didn’t let the app search your work items.');
      const items = new Map(),
        people = new Map();
      for (const g of got)
        for (const i of g.issues) {
          if (items.has(i.key)) continue;
          const x = toItem(i);
          items.set(i.key, x.item);
          x.people.forEach((p) => people.has(p.id) || people.set(p.id, p));
        }
      let total = null;
      try {
        const r = await get(route`/rest/api/3/search/approximate-count`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ jql: 'created >= "2000-01-01"' }) });
        if (r.ok) total = (await r.json()).count ?? null;
      } catch (e) {
        if (!(e instanceof Oops)) throw e;
      } // the number is nice to have
      return { items: [...items.values()].slice(0, 400), people: [...people.values()], more: got.some((g) => g.more), total };
    },
    async issue(key) {
      if (!KEY.test(key)) return null;
      const r = await get(route`/rest/api/3/issue/${key}?fields=${FIELDS}`);
      if (!r.ok) return null;
      const b = await r.json(),
        x = toItem(b);
      return { ...x.item, people: x.people, desk: b.fields?.project?.projectTypeKey === 'service_desk', project: b.fields?.project?.key };
    },
    // Who can open this work item: how many, and which of the people it's about. Null when the app or you may not read users.
    async readers(key, ids) {
      if (!KEY.test(key)) return null;
      const may = await get(route`/rest/api/3/mypermissions?permissions=USER_PICKER`);
      if (may.ok && (await may.json()).permissions?.USER_PICKER?.havePermission === false) return null;
      let all = null;
      // Jira gives nobody for an empty search and everybody for a dot, which we compared with a search for every letter
      for (let at = 0, seen = new Set(); at < 1000; at += 100) {
        const r = await get(route`/rest/api/3/user/viewissue/search?issueKey=${key}&query=.&startAt=${at}&maxResults=100`);
        if (!r.ok) break;
        const page = await r.json();
        page.filter((u) => u.accountType === 'atlassian' && u.active !== false).forEach((u) => seen.add(u.accountId));
        all = seen;
        if (page.length < 100) break;
      }
      const among = [];
      for (const id of ids.slice(0, 20)) {
        if (all?.has(id)) {
          among.push(id);
          continue;
        }
        const r = await get(route`/rest/api/3/user/viewissue/search?issueKey=${key}&accountId=${id}`);
        if (!r.ok) return all ? { count: all.size, among, most: all.size >= 900 } : null;
        if ((await r.json()).some((u) => u.accountId === id)) among.push(id);
      }
      return { count: all?.size || null, among, most: (all?.size || 0) >= 900 };
    },
    since: () => new Date(now() - 400 * DAY).toISOString().slice(0, 10),
  };
}
