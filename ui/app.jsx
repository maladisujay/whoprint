import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

const many = (n, one, more) => `${n.toLocaleString('en')} ${n === 1 ? one : more}`;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

// ---------- the text, with bars, clue words and warnings in it ----------
function pieces(text, marks, edges = []) {
  const cuts = [...new Set([0, text.length, ...edges, ...marks.flatMap((m) => [m.start, m.end])])].filter((x) => x >= 0 && x <= text.length).sort((a, b) => a - b),
    out = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]],
      on = marks.filter((m) => m.start <= a && m.end >= b).sort((x, y) => x.z - y.z)[0];
    if (on?.bar) {
      if (on.start === a) out.push({ ...on, a, b: on.end });
      continue;
    }
    out.push({ ...(on || {}), a, b });
  }
  return out;
}

function Bar({ m, text, person, selected, onPick, checked }) {
  const open = person?.open,
    name = text.slice(m.start, m.end),
    who = m.n ? `Covered name ${m.n}` : 'Covered name, but it isn’t clear whose',
    say = !checked ? who : open ? `${who}, ${name}: can be worked out, fits ${many(person.fits, 'person', 'people')}` : `${who}: not worked out`;
  return (
    <button type="button" className={`bar${open ? ' glass' : ''}${selected ? ' on' : ''}`} aria-label={say} aria-pressed={open ? selected : undefined} onClick={() => onPick(m.n)} data-n={m.n || ''}>
      <span className="name" aria-hidden="true">
        {name}
      </span>
      <span className="ink" aria-hidden="true">
        <i>{m.n || '?'}</i>
      </span>
      {open && person.fits > 1 && (
        <span className="of" aria-hidden="true">
          1 of {person.fits}
        </span>
      )}
    </button>
  );
}

function Paper({ doc, spans, result, picked, setPicked }) {
  const { text } = doc,
    people = result?.people || [];
  const marks = [
    ...(spans?.spans || []).map((s) => ({ ...s, bar: true, z: 0 })),
    ...people.filter((p) => p.open).flatMap((p) => [p, ...p.more].flatMap((x) => x.words).map((w, k) => ({ start: w.start, end: w.end, clue: p.n, k, z: p.n === picked ? 1 : 2 }))),
    ...(result?.comments || []).flatMap((c) => c.words.map((w, k) => ({ start: w.start, end: w.end, clue: c.n, k, z: 1 }))),
    ...people.filter((p) => p.hint).map((p) => ({ start: p.hint.start, end: p.hint.end, hint: p.n, z: 2 })),
    ...(result?.readers?.repeats || []).map((r) => ({ ...r, warn: 'From an internal note', z: 3 })),
    ...(result?.small || []).map((r) => ({ ...r, warn: 'Small group', z: 4 })),
  ];
  const draw = (from, to) =>
    pieces(text, marks, [from, to])
      .filter((p) => p.a >= from && p.b <= to)
      .map((p, i) => {
        const t = text.slice(p.a, p.b);
        if (p.bar) return <Bar key={`b${p.start}`} m={p} text={text} person={people.find((x) => x.n === p.n)} selected={picked === p.n} onPick={setPicked} checked={!!result} />;
        if (p.clue)
          return (
            <mark key={`c${p.a}`} className={`clue${p.clue === picked ? ' on' : ''}`} data-clue={p.clue} data-k={p.k} onClick={() => setPicked(p.clue)}>
              {t}
            </mark>
          );
        if (p.hint)
          return (
            <mark key={`h${p.a}`} className="hint">
              {t}
            </mark>
          );
        if (p.warn)
          return (
            <mark key={`w${p.a}`} className="warn" title={p.warn}>
              {t}
            </mark>
          );
        return (
          <React.Fragment key={i}>
            {t.split(/\n{2,}/).map((x, k) => (
              <React.Fragment key={k}>
                {k > 0 && <span className="gap">{'\n'}</span>}
                {x}
              </React.Fragment>
            ))}
          </React.Fragment>
        );
      });
  if (doc.writers) {
    const rows = result?.comments || doc.comments || [];
    return (
      <ol className="comments">
        {rows.map((c, i) => (
          <li key={i} className={c.fits ? 'hit' : ''}>
            <button type="button" className={`bar writer${c.fits ? ' glass' : ''}${picked === i + 1 ? ' on' : ''}`} onClick={() => c.fits && setPicked(i + 1)} aria-label={!result ? `Writer of comment ${i + 1}, unknown` : c.fits ? `Writer of comment ${i + 1}: these words fit ${many(c.fits, 'person', 'people')}. The app doesn’t say who.` : `Writer of comment ${i + 1}: not worked out`} data-n={i + 1}>
              <span className="name" aria-hidden="true">
                {c.fits ? `Fits ${many(c.fits, 'person', 'people')}` : 'Writer unknown'}
              </span>
              <span className="ink" aria-hidden="true">
                <i>?</i>
              </span>
            </button>
            <p>{draw(c.start, c.end)}</p>
          </li>
        ))}
      </ol>
    );
  }
  return <div className="text">{draw(0, text.length)}</div>;
}

// ---------- the line from the clue words to the work item ----------
function Line({ box, picked, stamp }) {
  const [d, setD] = useState(null);
  const measure = useCallback(() => {
    const root = box.current;
    if (!root || !picked) return setD(null);
    const word = root.querySelector(`[data-clue="${picked}"][data-k="0"]`) || root.querySelector(`[data-clue="${picked}"]`),
      card = root.querySelector(`[data-source="${picked}"]`),
      paper = root.querySelector('.paper');
    if (!word || !card || !paper) return setD(null);
    const o = root.getBoundingClientRect(),
      rects = [...word.getClientRects()],
      w = rects.at(-1),
      c = card.getBoundingClientRect(),
      p = paper.getBoundingClientRect(),
      side = c.left > p.right - 4,
      y = w.bottom + 3 - o.top;
    if (side) {
      // along the gap under the words, out of the paper, then to the card
      const x0 = w.left + Math.min(w.width / 2, 30) - o.left,
        x1 = (p.right + c.left) / 2 - o.left,
        x2 = c.left - o.left,
        y2 = c.top + Math.min(26, c.height / 2) - o.top,
        r = Math.min(8, Math.abs(y2 - y) / 2),
        s = y2 > y ? 1 : -1;
      setD({ path: Math.abs(y2 - y) < 2 ? `M${x0} ${y}H${x2}` : `M${x0} ${y}H${x1 - r}Q${x1} ${y} ${x1} ${y + r * s}V${y2 - r * s}Q${x1} ${y2} ${x1 + r} ${y2}H${x2}`, end: [x2, y2], start: [x0, y] });
    } else {
      const x1 = p.left + 9 - o.left,
        y2 = c.top - o.top,
        x0 = w.left - o.left + 2;
      setD({ path: `M${x0} ${y}H${x1 + 8}Q${x1} ${y} ${x1} ${y + 8}V${y2}`, end: [x1, y2], start: [x0, y] });
    }
  }, [box, picked]);
  useLayoutEffect(() => {
    measure();
    const t = setTimeout(measure, 350),
      ro = new ResizeObserver(measure);
    if (box.current) (ro.observe(box.current), box.current.querySelectorAll('.paper,.side > *').forEach((x) => ro.observe(x)));
    window.addEventListener('resize', measure);
    return () => (clearTimeout(t), ro.disconnect(), window.removeEventListener('resize', measure));
  }, [measure, stamp, box]);
  if (!d) return null;
  return (
    <svg className="line" aria-hidden="true">
      <path key={`${picked}-${stamp}`} d={d.path} pathLength="1" />
      <circle cx={d.start[0]} cy={d.start[1]} r="3.5" />
      <circle cx={d.end[0]} cy={d.end[1]} r="3.5" />
    </svg>
  );
}

// ---------- one clue and what to do about it ----------
function Fix({ w, text, onChange, busy, second }) {
  const [own, setOwn] = useState(null),
    s = w.softer;
  const write = (e) => {
    e.preventDefault();
    onChange({ start: w.start, end: w.end, put: own });
  };
  return (
    <div className="fix">
      <p>
        <span className="said">“{w.text}”</span>
      </p>
      {own === null ? (
        <div className="row">
          {s && (
            <button type="button" className={`btn small${second ? '' : ' main'}`} disabled={busy} onClick={() => onChange(s)}>
              {s.put.trim() ? <>Say “{s.put.trim()}” instead</> : 'Take these words out'}
            </button>
          )}
          <button type="button" className="btn small" disabled={busy} onClick={() => setOwn(text.slice(w.start, w.end))}>
            Write it differently
          </button>
        </div>
      ) : (
        <form className="row" onSubmit={write}>
          <input autoFocus aria-label="Your own words" value={own} onChange={(e) => setOwn(e.target.value)} maxLength={400} />
          <button className="btn small main" disabled={busy}>
            Use this
          </button>
          <button type="button" className="btn small" onClick={() => setOwn(null)}>
            Cancel
          </button>
        </form>
      )}
    </div>
  );
}
const Quote = ({ parts }) =>
  parts.map((p, i) =>
    p.hidden ? (
      <span key={i} className="other" role="img" aria-label="another person, not shown" />
    ) : p.me ? (
      <b key={i}>{p.t}</b>
    ) : (
      <React.Fragment key={i}>{p.t}</React.Fragment>
    ),
  );
const WHY = {
  back: 'The leave ended just before that day.',
  away: 'The leave covers that day.',
  day: 'Same day, same subject.',
  during: 'That day falls in these dates.',
  owner: 'The person it’s assigned to.',
  words: 'They share rare words.',
};

function Clue({ c, first, same, second, text, change, busy, openIssue, sample }) {
  return (
    <div className={`cluebox${same ? ' same' : ''}`}>
      {same ? null : <blockquote>
        <p className="src">
          {sample ? (
            <span className="key">{c.item.key}</span>
          ) : (
            <button type="button" className="key" onClick={() => openIssue(c.item.key)}>
              {c.item.key}
            </button>
          )}{' '}
          <Quote parts={c.item.title} />
        </p>
        <p>
          “<Quote parts={c.quote} />”
        </p>
      </blockquote>}
      {same ? null : <p className="why">
        {c.by === 'code' ? WHY[c.kind] : 'The same thing, in other words.'} {c.crossed > 0 && `${c.crossed === 1 ? 'Somebody else' : `${c.crossed} others`} would fit too, but had leave that day. `}
        <span className="by">{c.by === 'code' ? 'Found by plain code' : c.by === 'saved' ? 'Found by Rovo, saved with this sample' : 'Found by Rovo, checked by code'}</span>
      </p>}
      {first && <h4>Change the words, and the bar can close</h4>}
      {c.words.map((w) => (
        <Fix key={w.start + w.text} w={w} text={text} onChange={change} busy={busy} second={second} />
      ))}
    </div>
  );
}

function Person({ p, text, on, pick, change, busy, openIssue, sample }) {
  const all = [p, ...p.more].flatMap((c) => c.words).map((w) => w.softer).filter(Boolean);
  return (
    <article className={`card person${on ? ' on' : ''}`} data-source={p.n}>
      <h3>
        <button type="button" onClick={() => pick(on ? null : p.n)} aria-expanded={on}>
          <span className="pill">{p.name}</span>
          <span className="fits">{p.fits === 1 ? 'fits one person' : `fits ${p.fits} people`}</span>
        </button>
      </h3>
      {on && (
        <>
          {[p, ...p.more].map((c, i, list) => (
            <Clue key={i} c={c} first={i === 0} same={i > 0 && c.item.key === list[i - 1].item.key && JSON.stringify(c.quote) === JSON.stringify(list[i - 1].quote)} second={all.length > 1} text={text} change={change} busy={busy} openIssue={openIssue} sample={sample} />
          ))}
          {all.length > 1 && (
            <div className="all">
              <button type="button" className="btn main" disabled={busy} onClick={() => change(all)}>
                {all.length === 2 ? 'Use both suggestions' : `Use all ${all.length} suggestions`}
              </button>
            </div>
          )}
        </>
      )}
    </article>
  );
}

function Readers({ r, doc, setPlace, busy, change }) {
  const [key, setKey] = useState(doc.place || ''),
    [reply, setReply] = useState(!!doc.reply);
  useEffect(() => setKey(doc.place || ''), [doc.place]);
  const about = r?.among?.length || 0,
    all = doc.count || 0;
  let say = null;
  if (r?.problem) say = r.problem;
  else if (r?.unknown) say = 'Jira doesn’t let you count its users, so this can’t be shown.';
  else if (r?.place) say = r.customers ? 'The customer can read this.' : r.count ? `${r.most ? 'At least ' : ''}${many(r.count, 'person', 'people')} can open it.` : null;
  return (
    <section className="card readers">
      <h2>Who will really read it</h2>
      {say && <p className="big">{say}</p>}
      {r?.place && !r.problem && r.customers && r.count > 0 && <p>So can {many(r.count, 'colleague', 'colleagues')}.</p>}
      {r?.among && r.count > 0 && all > 0 && (
        <p className={about ? 'mind' : ''}>
          {about === 0
            ? all === 1 ? 'The person it’s about can’t open it.' : 'None of the people it’s about can open it.'
            : all === 1
              ? 'The person it’s about is one of them.'
              : about === all
                ? `${all === 2 ? 'Both' : `All ${all}`} people it’s about are among them.`
                : `${about} of the ${all} people it’s about ${about === 1 ? 'is' : 'are'} among them.`}
        </p>
      )}
      {r?.repeats?.length > 0 && (
        <>
          <p className="mind">{r.repeats.length === 1 ? 'One passage repeats an internal note:' : `${r.repeats.length} passages repeat an internal note:`}</p>
          {r.repeats.map((w) => (
            <Fix key={w.start} w={w} text={doc.text} onChange={change} busy={busy} />
          ))}
        </>
      )}
      {r?.customers && doc.names > 0 && <p>{many(doc.names, 'name is', 'names are')} covered. Leave names out of the reply, too.</p>}
      {doc.places ? (
        <label className="pickplace">
          Where it’s going
          <select value={doc.place || ''} disabled={busy} onChange={(e) => setPlace(e.target.value)}>
            {doc.places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <form
          className="pickplace"
          onSubmit={(e) => {
            e.preventDefault();
            setPlace(key, reply);
          }}>
          <label>
            Work item it’s going to
            <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="HR-31" autoComplete="off" />
          </label>
          <label className="tick">
            <input type="checkbox" checked={reply} onChange={(e) => setReply(e.target.checked)} /> As a reply to the customer
          </label>
          <button className="btn small" disabled={busy || !key.trim()}>
            See who can read it
          </button>
        </form>
      )}
    </section>
  );
}

function Covered({ res, doc, change, busy, now }) {
  const [name, setName] = useState('');
  const s = res.spans,
    asks = [...new Map(s.spans.filter((x) => x.asks).map((x) => [x.asks, x])).values()];
  return (
    <details className={`card covered${now ? ' now' : ''}`} open={now || undefined}>
      <summary>
        {now ? (asks.length ? `First: who is “${doc.text.slice(asks[0].start, asks[0].end)}”?` : 'Is another name in it?') : s.covered.length ? `${many(s.covered.length, 'name', 'names')} covered` : doc.writers ? 'No names in the comments' : 'No names found'}
      </summary>
      {asks.map((a) => (
        <label key={a.asks} className="ask">
          Several people are called “{doc.text.slice(a.start, a.end)}”
          <select defaultValue="" disabled={busy} onChange={(e) => change({ pick: { ...doc.pick, [a.asks]: e.target.value } })}>
            <option value="" disabled>
              Choose
            </option>
            {a.options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      ))}
      <ul>
        {s.covered.map((c) => (
          <li key={c.id}>
            {c.n}. {c.name}
            {!doc.writers && (
              <button type="button" className="link" disabled={busy} onClick={() => change({ open: [...(doc.open || []), c.id] })}>
                Don’t cover
              </button>
            )}
          </li>
        ))}
        {s.open.map((c) => (
          <li key={c.id}>
            {c.name}, not covered
            <button type="button" className="link" disabled={busy} onClick={() => change({ open: doc.open.filter((x) => x !== c.id) })}>
              Cover
            </button>
          </li>
        ))}
      </ul>
      {s.maybe.length > 0 && (
        <p>
          These look like names of people Jira doesn’t know:{' '}
          {s.maybe.map((m) => (
            <button key={m} type="button" className="link" disabled={busy} onClick={() => change({ extra: [...(doc.extra || []), m] })}>
              Cover {m}
            </button>
          ))}
        </p>
      )}
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) (change({ extra: [...(doc.extra || []), name.trim()] }), setName(''));
        }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Another name" aria-label="Another name to cover" />
        <button className="btn small" disabled={busy || !name.trim()}>
          Cover it
        </button>
      </form>
    </details>
  );
}

function Rovo({ doc, res, ask, busy, waiting, stop, sees, trouble }) {
  const [reading, setReading] = useState(false);
  const [shown, setShown] = useState(null);
  if (doc.writers) return <p className="note">Rovo isn’t used here. Its chat would show where the match is, and nobody should find out who wrote this.</p>;
  const done = res.ai.state === 'done' && !res.ai.stale;
  return (
    <section className="card rovo">
      <h2>Looser matches</h2>
      {waiting ? (
        <>
          <p role="status">Rovo is comparing. Confirm in its chat when it asks. The result appears here.</p>
          <button type="button" className="btn small" onClick={stop}>
            Stop waiting
          </button>
        </>
      ) : (
        <>
          <p>
            {done
              ? `Rovo compared your text with the work items. ${res.thrown.length ? `${many(res.thrown.length, 'match was', 'matches were')} thrown out: ${[...new Set(res.thrown)].join('. ').toLowerCase()}.` : 'Every match was checked against the source.'}`
              : res.ai.stale ? 'You changed the text after the AI looked at it. Another trace may be left, so let it look again. It sees codes instead of names.' : 'Plain code finds dates, shifts, owners and rare words. Rovo can also find the same thing said in other words. It sees codes instead of names.'}
          </p>
          <div className="row">
            {ask ? (
              <button type="button" className="btn small main" disabled={busy} onClick={ask}>
                {done || (res.ai.stale && !doc.sample) ? 'Ask Rovo again' : doc.sample ? 'Run it live with Rovo' : 'Ask Rovo'}
              </button>
            ) : (
              <span className="quiet">Rovo isn’t available here. Everything else still works.</span>
            )}
            <button type="button" className="btn small" disabled={busy || reading} onClick={() => (shown ? setShown(null) : (setReading(true), sees().then(setShown, trouble).finally(() => setReading(false))))} aria-expanded={!!shown}>
              {shown ? 'Hide it' : reading ? 'Reading…' : 'See what Rovo gets'}
            </button>
          </div>
          {shown && (
            <div className="sees" tabIndex="0" aria-label="Exactly what Rovo gets">
              <h4>Your text</h4>
              <p>{shown.draft}</p>
              <h4>{many(shown.notes.length, 'work item', 'work items')}</h4>
              {shown.notes.map((n) => (
                <p key={n.id}>
                  <b>{n.id}</b> {n.text}
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

const Promised = () => (
  <section className="card promise">
    <h2>Two answers before you share</h2>
    <p>
      <b>Who can be worked out.</b> The app compares the words around each covered name with your work items.
    </p>
    <p>
      <b>Who will really read it.</b> How many people can open it, and whether the people it’s about are among them.
    </p>
    <p className="quiet">It checks only your own text. It never tells you a name you didn’t cover yourself.</p>
  </section>
);

// ---------- the whole app ----------
export function App({ call, rovo, issue, openIssue, titled }) {
  const [home, setHome] = useState(null),
    [doc, setDoc] = useState(null),
    [res, setRes] = useState(null),
    [busy, setBusy] = useState(false),
    [oops, setOops] = useState(''),
    [picked, setPicked] = useState(null),
    [waiting, setWaiting] = useState(false),
    [writing, setWriting] = useState(false),
    [said, setSaid] = useState(''),
    [stamp, setStamp] = useState(0),
    box = useRef(null),
    turn = useRef(0);
  const trouble = (e) => setOops(e?.message || 'Something went wrong. Try again.');
  const load = async (id) => {
    const mine = ++turn.current;
    (setOops(''), setWaiting(false), setWriting(false), setPicked(null), setBusy(false));
    try {
      const d = await call('sample', { id });
      if (mine !== turn.current) return;
      (setDoc({ ...d, extra: [], open: [], pick: {} }), setRes(null));
    } catch (e) {
      if (mine === turn.current) trouble(e);
    }
  };
  useEffect(() => {
    call('home').then(setHome, trouble);
    if (issue) blank();
    else load('complaint');
  }, []);
  function blank() {
    turn.current++;
    (setOops(''), setWaiting(false), setPicked(null), setRes(null), setWriting(true), setBusy(false));
    setDoc({ text: '', title: '', writers: false, place: issue || '', extra: [], open: [], pick: {}, mine: true });
  }
  const take = (v, keep) => {
    setDoc((d) => ({ ...d, id: v.id, rev: v.rev, text: v.text, title: v.title, writers: v.writers, sample: v.sample, place: v.place, reply: v.reply, extra: v.extra, open: v.open, count: v.result.people?.length || 0, names: v.result.spans.covered.length }));
    setRes(v.result);
    setStamp((x) => x + 1);
    const hits = (v.result.people || []).filter((p) => p.open).map((p) => p.n),
      wr = (v.result.comments || []).filter((c) => c.fits).map((c) => c.n),
      open = v.writers ? wr : hits;
    setPicked((p) => (keep && open.includes(p) ? p : (open.find((n) => n > (p || 0)) ?? open[0] ?? null)));
    return v;
  };
  const check = async (more = {}, keep = true) => {
    const mine = ++turn.current,
      d = { ...doc, ...more };
    (setBusy(true), setOops(''));
    try {
      const v = await call('check', { id: d.id, before: !!d.id, text: d.text, title: d.title, sample: d.sample, writers: d.writers, place: d.place, reply: d.reply, extra: d.extra, open: d.open, pick: d.pick });
      if (mine !== turn.current) return;
      (setDoc((x) => ({ ...x, pick: d.pick })), setWriting(false));
      take(v, keep);
      const r = v.result,
        n = (r.people || r.comments).filter((p) => p.open || p.fits).length;
      setSaid(`${n} of ${(r.people || r.comments).length} can be worked out.`);
    } catch (e) {
      if (mine === turn.current) trouble(e);
    } finally {
      if (mine === turn.current) setBusy(false);
    }
  };
  const change = (list) => {
    // from the end to the beginning, so that the places before stay right
    let t = doc.text,
      edge = Infinity;
    const s = [].concat(list).sort((a, b) => b.start - a.start);
    for (const x of s) if (x.end <= edge) ((t = t.slice(0, x.start) + x.put + t.slice(x.end)), (edge = x.start));
    check({ text: s.length > 1 ? t.replace(/(^|[.!?]\s+|\n)([a-z])/g, (m, a, b) => a + b.toUpperCase()) : one(t, s[0]) });
  };
  // a sentence that lost its first words starts with a capital letter again
  const one = (t, s) => t.replace(/(^|[.!?]\s+|\n)([a-z])/g, (m, a, b, i) => (Math.abs(i - s.start) < 4 && /[A-Z]/.test(doc.text[s.start] || '') ? a + b.toUpperCase() : m));
  const askRovo = async () => {
    setOops('');
    const mine = turn.current;
    try {
      const { prompt } = await call('askRovo', { id: doc.id });
      if (mine !== turn.current) return;
      setWaiting(true);
      await rovo(prompt);
    } catch (e) {
      (setWaiting(false), trouble(e?.message ? e : { message: 'Rovo didn’t open. Everything else still works.' }));
    }
  };
  useEffect(() => {
    // while the author is typing, an answer waits, so it can't put the old text back
    if (!waiting || !doc?.id || writing || busy) return;
    let on = true,
      n = 0;
    const t = setInterval(async () => {
      if (++n > 100) return (setWaiting(false), setOops('Rovo hasn’t answered. You can ask it again, or carry on without it.'));
      try {
        const v = await call('answer', { id: doc.id });
        if (on && !v.waiting && (v.rev || 0) >= (doc.rev || 0)) (setWaiting(false), take(v, false), setSaid('Rovo has answered.'));
      } catch (e) {
        if (on) (setWaiting(false), trouble(e));
      }
    }, 2500);
    return () => ((on = false), clearInterval(t));
  }, [waiting, doc?.id, writing, busy]);
  const copy = async () => {
    const s = res.spans.spans;
    let out = '',
      i = 0;
    const reply = (t) => (/(^|[.!?]\s*|\n)$/.test(t) ? 'A colleague' : 'a colleague');
    for (const x of s) ((out += doc.text.slice(i, x.start) + (res.readers?.customers ? reply(doc.text.slice(0, x.start)) : x.n ? `[Person ${x.n}]` : '[name]')), (i = x.end));
    out += doc.text.slice(i);
    try {
      await navigator.clipboard.writeText(out);
    } catch {
      const a = document.createElement('textarea');
      ((a.value = out), document.body.append(a), a.select(), document.execCommand('copy'), a.remove());
    }
    (setSaid('Copied.'), setCopied(true), setTimeout(() => setCopied(false), 2000));
  };
  const [copied, setCopied] = useState(false);
  const again = async (id) => {
    const mine = ++turn.current;
    try {
      const v = await call('open', { id });
      if (mine !== turn.current) return;
      (setWriting(false), setDoc({ extra: [], open: [], pick: {}, mine: true }), take(v, false));
    } catch (e) {
      if (mine === turn.current) trouble(e);
    }
  };
  const forget = async () => {
    try {
      const r = await call('forget');
      (setHome(await call('home')), blank(), setSaid(`${r.deleted} deleted.`), setGone(r.deleted));
    } catch (e) {
      trouble(e);
    }
  };
  const [gone, setGone] = useState(null);
  const unclear = !!res && !doc.writers && (res.spans.spans.some((x) => x.asks) || res.spans.maybe.length > 0);
  const units = res ? res.people || res.comments : [],
    opened = units.filter((p) => p.open || p.fits),
    head = useMemo(() => {
      if (!res) return null;
      const w = !!res.comments,
        n = opened.length,
        all = units.length;
      if (!all) return { big: res.spans.spans.length ? 'One name isn’t clear yet.' : 'No names found.', sub: res.spans.spans.length ? 'Choose who it is, then it can be checked.' : 'Add the name of the person it’s about below. Without a name, choose “anonymous comments” when you edit the text.' };
      if (!n && res.ai.stale) return { big: 'Plain code finds nobody in the new words.', sub: 'The AI has only seen the words from before. Ask Rovo to look again: a story can give someone away in more than one place.', calm: true };
      if (!n) return { big: w ? 'No writer was worked out.' : all === 1 ? 'The name was not worked out.' : 'Nobody was worked out.', sub: `Not worked out from the ${many(res.looked.count, 'item', 'items')} checked. That isn’t a guarantee: colleagues know things that aren’t written down.`, calm: true };
      return { big: w ? (n === 1 ? 'One comment gives its writer away.' : `${n} comments give their writers away.`) : `${n} of ${all} ${all === 1 ? 'person' : 'people'} can be worked out.`, sub: w ? 'The app doesn’t say who. Soften the words, and it stays that way.' : 'The names are covered. The words around them aren’t.' };
    }, [res]);

  return (
    <main className={`page${issue ? ' panel' : ''}`}>
      <header>
        {/* Jira already shows the name above the page */}
        <h1 className={titled ? 'sr' : undefined}>
          <span className="mark">Who</span>print
        </h1>
        <p>You covered the names. This shows who can still be worked out, and who will read it.</p>
      </header>
      <nav aria-label="Texts">
        <button type="button" className={`tab own${doc?.mine || (doc && !doc.sample) ? ' on' : ''}`} onClick={blank}>
          Check my own text
        </button>
        {/* in a work item there's a real text to check, so the samples stay on the main page */}
        {!issue && <span className="lead">or try a sample:</span>}
        {(issue ? [] : home?.samples || []).map((s) => (
          <button key={s.id} type="button" className={`tab${doc?.sample === s.id ? ' on' : ''}`} aria-pressed={doc?.sample === s.id} onClick={() => load(s.id)}>
            {s.name}
          </button>
        ))}
      </nav>
      {oops && (
        <p className="oops" role="alert">
          {oops}
        </p>
      )}
      <p className="sr" role="status" aria-live="polite">
        {busy ? 'Checking' : said}
      </p>
      {!doc ? (
        !oops && <p className="quiet">Opening…</p>
      ) : writing ? (
        <div className="desk">
        <form
          className="paper write"
          onSubmit={(e) => {
            e.preventDefault();
            check({}, false);
          }}>
          <label>
            Your text
            <textarea value={doc.text} onChange={(e) => (turn.current++, setDoc({ ...doc, text: e.target.value }))} readOnly={busy} rows={11} placeholder="Paste the text you’re about to share, with the real names in it. They get covered." />
          </label>
          <fieldset>
            <legend>Who is it about?</legend>
            <label className="tick">
              <input type="radio" name="w" checked={!doc.writers} onChange={() => setDoc({ ...doc, writers: false })} /> I know the people, and their names are in it
            </label>
            <label className="tick">
              <input type="radio" name="w" checked={doc.writers} onChange={() => setDoc({ ...doc, writers: true })} /> These are anonymous comments, one per line, and I don’t know who wrote them
            </label>
          </fieldset>
          <div className="row ends">
            <label>
              Work item it’s going to, if you know
              <input value={doc.place || ''} onChange={(e) => setDoc({ ...doc, place: e.target.value })} placeholder="HR-31" autoComplete="off" />
            </label>
            <button className="btn main large" disabled={busy || !doc.text.trim()}>
              {busy ? 'Checking…' : 'Check before I share'}
            </button>
          </div>
          {home?.mine.length > 0 && !doc.id && (
            <div className="recent">
              <h2>Your last checks</h2>
              {home.mine.map((c) => (
                <button key={c.id} type="button" className="link" onClick={() => again(c.id)}>
                  {new Date(c.at).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}
                  {c.writers ? ', comments' : c.people !== null && `, ${many(c.people, 'person', 'people')}`}
                </button>
              ))}
            </div>
          )}
          <p className="quiet">Only you can see this. It’s deleted after seven days, or when you press Delete my checks. {gone !== null && <b>{gone ? `${many(gone, 'check', 'checks')} deleted.` : 'Nothing left to delete.'}</b>}</p>
        </form>
        {!issue && <Promised />}
        </div>
      ) : (
        <div className="desk" ref={box} aria-busy={busy}>
          <section className="paper" aria-label="Your text">
            <h2>{doc.title || (doc.writers ? 'Your comments' : 'Your text')}</h2>
            <Paper doc={doc} spans={res?.spans || doc.spans} result={res} picked={picked} setPicked={(n) => setPicked((p) => (p === n ? null : n))} />
            <div className="row actions">
              {!res ? (
                <button type="button" className="btn main large" disabled={busy} onClick={() => check({}, false)}>
                  {busy ? 'Checking…' : 'Check before I share'}
                </button>
              ) : (
                <>
                  <button type="button" className={`btn${opened.length ? '' : ' main'}`} disabled={busy} onClick={copy}>
                    {copied ? 'Copied' : doc.writers ? 'Copy the comments' : 'Copy with names covered'}
                  </button>
                  {doc.sample ? (
                    <button type="button" className="btn" disabled={busy} onClick={() => load(doc.sample)}>
                      Start over
                    </button>
                  ) : (
                    <button type="button" className="btn" disabled={busy} onClick={() => setWriting(true)}>
                      Edit the text
                    </button>
                  )}
                  {busy && <span className="quiet">Checking again…</span>}
                </>
              )}
            </div>
          </section>
          <div className="side">
            {!res ? (
              <Promised />
            ) : (
              <>
                <section className={`answer${head.calm ? ' calm' : ''}`}>
                  <h2>{head.big}</h2>
                  <p>{head.sub}</p>
                </section>
                {unclear && <Covered res={res} doc={doc} busy={busy} change={(m) => check(m)} now />}
                {res.people?.filter((p) => p.open).map((p) => <Person key={p.id} p={p} text={doc.text} on={picked === p.n} pick={setPicked} change={change} busy={busy} openIssue={openIssue} sample={!!doc.sample} />)}
                {res.comments?.filter((c) => c.fits).map((c) => (
                  <article key={c.n} className={`card person${picked === c.n ? ' on' : ''}`} data-source={c.n}>
                    <h3>
                      <button type="button" aria-expanded={picked === c.n} onClick={() => setPicked(picked === c.n ? null : c.n)}>
                        <span className="pill">Comment {c.n}</span>
                        <span className="fits">{c.fits === 1 ? 'fits one person' : `fits ${c.fits} people`}</span>
                      </button>
                    </h3>
                    {picked === c.n && (
                      <>
                        <p className="why">These words fit {c.fits === 1 ? 'only one person' : `only ${c.fits} people`} in your work items. The app doesn’t show who, or where that stands.</p>
                        <h4>Change the words, and the bar can close</h4>
                        {c.words.map((w) => (
                          <Fix key={w.start + w.text} w={w} text={doc.text} onChange={change} busy={busy} />
                        ))}
                      </>
                    )}
                  </article>
                ))}
                {res.people?.filter((p) => p.hint).map((p) => (
                  <article key={'h' + p.n} className="card small">
                    <h3>Telling words about person {p.n}</h3>
                    <p>No work item matches them, so the bar stays closed. Colleagues may still know who it was.</p>
                    <Fix w={p.hint} text={doc.text} onChange={change} busy={busy} />
                  </article>
                ))}
                {res.small.map((s) => (
                  <article key={s.start} className="card small">
                    <h3>A very small group</h3>
                    <p>
                      {s.say} Survey tools usually hide results for groups under five.
                    </p>
                    <Fix w={s} text={doc.text} onChange={change} busy={busy} />
                  </article>
                ))}
                <Readers r={res.readers} doc={doc} busy={busy} change={change} setPlace={(place, reply) => check({ place, ...(reply === undefined ? {} : { reply }) })} />
                <Rovo key={'r' + stamp} doc={doc} res={res} trouble={trouble} busy={busy} waiting={waiting} ask={rovo ? askRovo : null} sees={() => call('rovoSees', { id: doc.id })} stop={() => (setWaiting(false), call('stopRovo', { id: doc.id }).catch(() => {}))} />
                {!unclear && <Covered res={res} doc={doc} busy={busy} change={(m) => check(m)} />}
                <details className="card looked">
                  <summary>What was checked</summary>
                  <p>
                    {many(res.looked.count, 'work item', 'work items')} you can open{res.looked.total && res.looked.total > res.looked.count ? `, of about ${res.looked.total.toLocaleString('en')}` : ''}: titles, descriptions, people, dates and comments.
                  </p>
                  {res.looked.more && <p>There are more items than the app read. It took those with the covered people, the rare words of your text, and leave and shift plans.</p>}
                  <p>Not checked: attachments, Confluence, chats, and items you can’t open.{res.staff === 'items' && ' Names come from these items only, so someone who never appears in them isn’t recognized.'}</p>
                  {res.looked.keys ? null : <p>The list isn’t shown here, because it could point at the writer.</p>}
                  {res.looked.keys && <p className="keys">{res.looked.keys.slice(0, 120).join(', ')}{res.looked.keys.length > 120 && ' …'}</p>}
                </details>
              </>
            )}
          </div>
          <Line box={box} picked={picked} stamp={stamp} />
        </div>
      )}
      <footer>
        <button type="button" className="link" onClick={forget} disabled={busy}>
          Delete my checks
        </button>
        <span>{doc?.sample ? 'The sample company, its people and work items are invented.' : 'Your texts are stored for you alone, for seven days.'}</span>
      </footer>
    </main>
  );
}
