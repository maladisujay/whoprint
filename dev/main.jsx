// The same screen and the same rules as in Jira, in a normal browser, with the browser as storage. For trying and testing.
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../ui/app.jsx';
import { makeService } from '../src/service.js';
import '../ui/main.css';
const m = new Map(),
  c = (x) => (x === undefined ? undefined : structuredClone(x));
const store = {
  get: async (k) => c(m.get(k)),
  set: async (k, v) => void m.set(k, c(v)),
  del: async (k) => void m.delete(k),
  list: async (p) => [...m].filter(([k]) => k.startsWith(p)).map(([key, v]) => ({ key, value: c(v) })),
};
const people = [
  { id: 'a1', name: 'Imogen Hartley' },
  { id: 'a2', name: 'Sam Okoro' },
  { id: 'a3', name: 'Sam Lindgren' },
];
const jira = {
  people: async () => people,
  items: async () => ({ items: [{ key: 'HR-5', type: 'Task', summary: 'Leave in May', text: 'Sam Okoro: 4 to 15 May. Imogen Hartley: 18 to 22 May.', created: '2026-05-01', comments: [] }], people: [], more: false, total: 1 }),
  issue: async (key) => (key === 'HR-1' ? { key, summary: 'Notes', comments: [], people: [] } : null),
  readers: async (k, ids) => ({ count: 3, among: ids }),
};
const service = makeService({ store, now: () => new Date(), me: 'you', jira });
globalThis.__service = service;
const q = new URLSearchParams(location.search);
if (q.get('dark')) document.documentElement.dataset.colorMode = 'dark';
// For testing the waiting and the answer without Rovo: gives one fixed match after a moment
const pretend = async (prompt) => {
  const check = prompt.split(' ').pop();
  await service.agentGet({ check });
  setTimeout(() => service.agentSave({ check, matches: [{ about: 1, words: 'dropped the vase', note: 'none', softer: 'had an accident' }] }), 600);
};
createRoot(document.getElementById('root')).render(<App call={async (n, p) => (await new Promise((r) => setTimeout(r, 120)), c(await service[n](c(p || {}))))} rovo={q.get('rovo') ? pretend : null} issue={q.get('issue')} openIssue={() => {}} />);
