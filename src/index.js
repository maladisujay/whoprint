// Connects the app to Jira and Forge storage. Everything runs as the signed-in person.
import api, { route } from '@forge/api';
import { kvs, WhereConditions } from '@forge/kvs';
import Resolver from '@forge/resolver';
import { makeService } from './service.js';
import { makeJira } from './jira.js';
import { Oops } from './oops.js';

const store = {
  get: (k) => kvs.get(k),
  // everything is gone after seven days, even if nobody presses delete
  set: (k, v) => kvs.set(k, v, { ttl: { value: 7, unit: 'DAYS' } }),
  del: (k) => kvs.delete(k),
  async list(prefix) {
    const out = [];
    let cursor;
    do {
      let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(50);
      if (cursor) q = q.cursor(cursor);
      const r = await q.getMany();
      out.push(...r.results.map((x) => ({ key: x.key, value: x.value })));
      cursor = r.nextCursor;
    } while (cursor && out.length < 200);
    return out;
  },
};
const jira = makeJira({ ask: (url, opts) => api.asUser().requestJira(url, opts), route });
const service = (accountId) => makeService({ store, jira, now: () => new Date(), me: accountId || 'nobody' });

// Jira shows its own "Allow access" question when this error reaches it, so it must never be swallowed.
const consent = (e) => {
  if (e?.name === 'NEEDS_AUTHENTICATION_ERR') throw e;
};
const resolver = new Resolver();
for (const name of ['home', 'sample', 'names', 'check', 'open', 'askRovo', 'answer', 'stopRovo', 'rovoSees', 'forget'])
  resolver.define(name, async ({ payload, context }) => {
    try {
      return { ok: await service(context.accountId)[name](payload || {}) };
    } catch (e) {
      consent(e);
      if (e instanceof Oops) return { oops: e.message };
      // never log what somebody wrote
      console.error(name, e?.name, String(e?.stack || '').split('\n').slice(1, 4).join(' '));
      return { oops: 'Something went wrong on our side. Your text is still here. Try again.' };
    }
  });
export const handler = resolver.getDefinitions();

const agent = (name) => async (payload, context) => {
  try {
    return await service(context?.principal?.accountId)[name](payload || {});
  } catch (e) {
    consent(e);
    if (e instanceof Oops) return { problem: e.message };
    console.error(name, e?.name, String(e?.stack || '').split('\n').slice(1, 4).join(' '));
    return { problem: 'Something went wrong. Try again.' };
  }
};
export const agentGet = agent('agentGet'),
  agentSave = agent('agentSave'),
  agentText = agent('agentText');
