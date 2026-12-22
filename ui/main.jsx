import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { invoke, view, rovo, router } from '@forge/bridge';
import { App } from './app.jsx';
import './main.css';

const call = async (name, payload) => {
  const r = await invoke(name, payload || {});
  if (r?.oops) throw new Error(r.oops);
  return r.ok;
};
// When the chat was closed, Jira opens it but can lose the question. The page gets narrower when that happens, so the question is sent once more.
let turn = 0;
async function askRovo(prompt) {
  const mine = ++turn,
    wide = window.innerWidth,
    open = () => rovo.open({ type: 'forge', agentName: 'Everyone Knows Who', agentKey: 'matcher', prompt });
  await open();
  for (let i = 0; i < 16; i++) {
    await new Promise((r) => setTimeout(r, 500));
    if (mine !== turn) return;
    if (window.innerWidth < wide - 150) {
      await new Promise((r) => setTimeout(r, 2500));
      if (mine === turn) await open();
      return;
    }
  }
}
class Safe extends React.Component {
  state = { broke: false };
  static getDerivedStateFromError() {
    return { broke: true };
  }
  render() {
    return this.state.broke ? (
      <main className="page">
        <h1>This screen broke.</h1>
        <p>Your last check is saved. Open the page again to carry on.</p>
        <button className="btn main" onClick={() => this.setState({ broke: false })}>
          Open it again
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function Start() {
  const [ready, setReady] = useState(null);
  useEffect(() => {
    // the page doesn't wait for the answer about Rovo
    view.getContext().then(
      (c) => setReady((r) => ({ ...r, issue: c.extension?.issue?.key || null })),
      () => setReady((r) => ({ ...r, issue: null })),
    );
    rovo.isEnabled().then((on) => setReady((r) => ({ ...r, on })), () => {});
  }, []);
  if (ready?.issue === undefined)
    return (
      <main className="page">
        <p className="quiet">Opening…</p>
      </main>
    );
  return <App titled call={call} rovo={ready.on ? askRovo : null} issue={ready.issue} openIssue={(key) => router.open(`/browse/${encodeURIComponent(key)}`)} />;
}
view.theme.enable();
createRoot(document.getElementById('root')).render(
  <Safe>
    <Start />
  </Safe>,
);
