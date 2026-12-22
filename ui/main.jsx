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
    Promise.all([view.getContext(), rovo.isEnabled().catch(() => false)]).then(
      ([c, on]) => setReady({ issue: c.extension?.issue?.key || null, on }),
      () => setReady({ issue: null, on: false }),
    );
  }, []);
  if (!ready) return null;
  return <App titled call={call} rovo={ready.on ? askRovo : null} issue={ready.issue} openIssue={(key) => router.open(`/browse/${encodeURIComponent(key)}`)} />;
}
view.theme.enable();
createRoot(document.getElementById('root')).render(
  <Safe>
    <Start />
  </Safe>,
);
