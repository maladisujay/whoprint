// Plays the whole app in a real browser, checks every step and saves pictures: node dev/walk.mjs <folder> [light|dark|phone]
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const at = (p) => statSync(new URL(p, import.meta.url)).mtimeMs;
// an old build would test yesterday's app
for (const d of ['../ui/', '../src/']) for (const f of readdirSync(new URL(d, import.meta.url))) if (!/test/.test(f) && at(d + f) > at('./out/main.js')) throw new Error(`${f} is newer than the build. Run: npm run walk`);
const [out, mode = 'light', only = ''] = process.argv.slice(2),
  dir = mkdtempSync(join(tmpdir(), 'ekw-')),
  port = 9300 + Math.floor(Math.random() * 600),
  chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--user-data-dir=' + dir, '--no-first-run', '--allow-file-access-from-files', '--remote-debugging-port=' + port, 'about:blank'], { stdio: 'ignore' }),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  pend = {},
  errs = [];
mkdirSync(out, { recursive: true });
let ws, id = 0, pass = 0, fail = 0;
const ok = (n, c, x) => (c ? pass++ : (fail++, console.log('FAIL', n, x ?? ''))),
  cdp = (method, params = {}) => new Promise((r) => ((pend[++id] = r), ws.send(JSON.stringify({ id, method, params })))),
  ev = async (f, ...a) => {
    const r = await cdp('Runtime.evaluate', { expression: `(${f})(...${JSON.stringify(a)})`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) console.log('EVAL', r.exceptionDetails.exception?.description?.slice(0, 300));
    return r.result?.value;
  };
const text = () => ev(() => document.body.innerText),
  click = async (t, wait = 450) => {
    const hit = await ev((t) => {
      const b = [...document.querySelectorAll('button,summary')].filter((x) => x.offsetParent && !x.disabled).find((x) => x.innerText.trim().startsWith(t) || x.getAttribute('aria-label')?.startsWith(t));
      if (!b) return false;
      b.scrollIntoView({ block: 'nearest' });
      b.click();
      return true;
    }, t);
    ok('button ' + t, hit);
    await sleep(wait);
  },
  type = async (sel, v) => {
    await ev((sel, v) => {
      const e = document.querySelector(sel);
      Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(e, v);
      e.dispatchEvent(new Event('input', { bubbles: true }));
    }, sel, v);
    await sleep(60);
  },
  shot = async (name) => {
    await sleep(1150);
    const h = await ev(() => document.documentElement.scrollHeight);
    const w = mode === 'phone' ? 390 : 1280;
    const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(h, 2600), scale: 1 } });
    writeFileSync(join(out, `${name}-${mode}.png`), Buffer.from(r.data, 'base64'));
  },
  wide = async (n) => ok(n + ' fits the width', await ev(() => document.documentElement.scrollWidth <= innerWidth + 1), await ev(() => document.documentElement.scrollWidth));
try {
  for (let i = 0; i < 60; i++) {
    try {
      const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
      ws = new WebSocket(t.webSocketDebuggerUrl);
      await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
      break;
    } catch {
      await sleep(150);
    }
  }
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) (pend[d.id](d.result || {}), delete pend[d.id]);
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.slice(0, 300));
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push(d.params.args.map((a) => a.value || a.description).join(' ').slice(0, 300));
  };
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: mode === 'phone' ? 390 : 1280, height: 860, deviceScaleFactor: 1, mobile: mode === 'phone' });
  const page = 'file://' + encodeURI(fileURLToPath(new URL('./index.html', import.meta.url))) + (mode === 'dark' ? '?dark=1' : '');
  await cdp('Page.navigate', { url: page });
  for (let i = 0; i < 40 && !(await ev(() => !!document.querySelector('.paper'))); i++) await sleep(150);

  ok('starts with the complaint', (await text()).includes('What we learned from the Larkspur order'));
  ok('no name can be read before the check', await ev(() => [...document.querySelectorAll('.bar .name')].every((x) => getComputedStyle(x).visibility === 'hidden')));
  await wide('start');
  await shot('1-start');
  await click('Check before I share', 900);
  ok('two of three', (await text()).includes('2 of 3 people can be worked out'));
  ok('one main button in the card', (await ev(() => document.querySelectorAll('.card.person .btn.main').length)) === 1);
  ok('one bar stays black', (await ev(() => document.querySelectorAll('.bar:not(.glass)').length)) === 1);
  ok('the line is drawn', await ev(() => !!document.querySelector('.line path')));
  ok('readers', (await text()).includes('24 people can open it') && (await text()).includes('All 3 people it’s about are among them'));
  await wide('result');
  await shot('2-result');
  await click('Take these words out', 900);
  ok('Yuki closes', (await text()).includes('1 of 3 people can be worked out'), await ev(() => document.querySelector('.answer').innerText));
  await shot('3-one-fixed');
  await click('Say “was working that day”', 900);
  if ((await text()).includes('1 of 3')) await click('Say “', 900);
  ok('nobody left', (await text()).includes('Nobody was worked out'), await ev(() => document.querySelector('.text').innerText));
  ok('says it’s no guarantee', (await text()).includes('Not worked out from the 30 items checked. That isn’t a guarantee'));
  await ev(() => { const s = document.querySelector('.readers select'); s.value = 'hr'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(700);
  ok('smaller audience', (await text()).includes('2 people can open it') && (await text()).includes('None of the people it’s about can open it'));
  await shot('4-nobody');
  for (const [name, want] of [['Survey comments', 'One comment gives its writer away'], ['Incident review', '2 of 2 people can be worked out'], ['Reply to a customer', 'The customer can read this'], ['Research quotes', '2 of 3 people can be worked out']]) {
    await click(name, 500);
    await click('Check before I share', 900);
    ok(name, (await text()).includes(want), (await text()).slice(200, 900));
    await wide(name);
    await shot('5-' + name.toLowerCase().replace(/ /g, '-'));
    if (name === 'Survey comments') ok('no name and no source for an unknown writer', !/Callum|Fraser|HR-21|Fatou/.test(await ev(() => document.querySelector('.desk').innerText.replace(/[\s\S]*What was checked/, ''))) );
  }
  await click('Incident review', 500);
  await click('Check before I share', 900);
  await click('See what Rovo gets', 600);
  ok('what Rovo gets has no names', !/Bogdan|Ionescu|Priya|Raman|Amara|Okonkwo|Tanabe|Yuki/.test(await ev(() => document.querySelector('.sees').innerText)) && (await ev(() => document.querySelector('.sees').innerText)).includes('[NAME 1]'));
  await shot('6-what-rovo-gets');
  await click('Check my own text', 500);
  await shot('7-own-text');
  await type('textarea', 'Sam was back on 18 May after two weeks off and dropped the vase. Dana Fox saw it.\nImogen Hartley cleaned up.');
  await click('Check before I share', 900);
  ok('two people called Sam: asks which', (await text()).includes('First: who is “Sam”?') && (await text()).includes('Several people are called “Sam”'), (await text()).slice(200, 900));
  ok('offers to cover a name it doesn’t know', (await text()).includes('Cover Dana Fox'));
  await shot('8-own-result');
  await ev(() => { const s = document.querySelector('.ask select'); s.value = 'a2'; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await sleep(800);
  ok('Sam Okoro was back from leave', (await text()).includes('can be worked out'), await ev(() => document.querySelector('.answer')?.innerText));
  await click('Delete my checks', 700);
  ok('deleted', /\d checks? deleted|deleted\./.test(await text()));
  // every control can be reached and seen with the keyboard
  await click('Complaint write-up', 500);
  await click('Check before I share', 900);
  ok('all controls have a name', await ev(() => [...document.querySelectorAll('button,input,select,textarea')].every((b) => b.textContent?.trim() || b.getAttribute('aria-label') || b.labels?.length)));
  ok('bars say it in words', await ev(() => /can be worked out, fits 1 person/.test(document.querySelector('.bar.glass').getAttribute('aria-label')) && /not worked out/.test(document.querySelector('.bar:not(.glass)').getAttribute('aria-label'))));
  // an answer that comes late never overwrites what the author is typing, and no button stays dead
  await click('Research quotes', 400);
  await click('Check before I share', 20);
  await click('Incident review', 500);
  ok('the button works after changing the text during a check', await ev(() => [...document.querySelectorAll('.paper button')].some((b) => b.innerText === 'Check before I share' && !b.disabled)));
  await cdp('Page.navigate', { url: page + (mode === 'dark' ? '&' : '?') + 'rovo=1' });
  await sleep(1500);
  await click('Check my own text', 300);
  await type('textarea', 'Sam Okoro dropped the vase.');
  await click('Check before I share', 700);
  await click('Ask Rovo', 500);
  await click('Edit the text', 200);
  await type('textarea', 'Something else entirely.');
  await sleep(3500);
  ok('typing isn’t overwritten by a late answer', (await ev(() => document.querySelector('textarea')?.value)) === 'Something else entirely.');
  await type('textarea', 'Sam Okoro dropped the vase.');
  await click('Check before I share', 700);
  await sleep(3600);
  ok('the answer appears by itself', (await text()).includes('Telling words about person 1') && (await text()).includes('Say “had an accident” instead'), (await text()).slice(300, 900));
  await click('See what Rovo gets', 500);
  ok('shows what Rovo got', (await ev(() => document.querySelector('.sees')?.innerText || '')).includes('[NAME 1] dropped the vase'));
  ok('no errors in the browser', !errs.length, errs.join('\n'));
} finally {
  chrome.kill();
  await sleep(200);
  try { rmSync(dir, { recursive: true, force: true }); } catch {}
}
console.log(`${mode}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
