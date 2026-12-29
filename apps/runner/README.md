# Hestia's browser

The runner does todos on websites. It runs beside OpenClaw, on the household's own computer.

- `src/runner.js` takes one job at a time from hestia-server. Each job gets a new browser and a new agent session.
- `src/browserGate.js` stands between the agent and the browser. It stops the agent while the member has the page. It hides
  what the member typed in secret. It refuses the agent's press on a final button, such as "Pay".
- `src/liveView.js` shows the page to the member's phone. Only the phone and the runner have the keys (`packages/live`).
- `src/agentTools.js` gives the agent `ask_member`, `wait_for_member` and `report_result`.

`npm test` runs all of it with Chrome on this computer and a false energy company. `npm run build` writes one file,
`dist/hestia-runner.mjs`, which needs only Node 22.

## Limits

- The final button is found by its words (`src/pressGuard.js`). A site with unusual words can pass. The agent's own rules
  (`vm/AGENTS.md`) are the second guard.
- A job has one tab. When a site opens a second one, the agent must close it before the member's turn.

## On the household's computer

`vm/` holds the service, the browser's network, the agent's rules and an example of the settings, for `~/.hestia-runner`.
`hestia-runner pair` shows the code for a phone.

1. Copy `dist/hestia-runner.mjs` and `vm/` into `~/.hestia-runner`. Put Node 22 or later in `~/.hestia-runner/node`.
2. Write `config.json` from the example, and the browser's token in `browser.token`. Only the owner may read them.
3. Copy `AGENTS.md` into the workspace of the OpenClaw agent `runner`.
4. In `openclaw.json`: the browser profile goes to the gate, not to the browser. The MCP server `hestia-runner` goes to the
   tools' address. Only the agent `runner` may use the browser and `hestia-runner__*`; `main` must deny both.
5. Start `hestia-runner.service` as a user service, with `loginctl enable-linger`.
