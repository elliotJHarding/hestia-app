# Hestia's browser

The runner does todos on websites. It runs beside OpenClaw, on the household's own computer.

- `src/runner.js` takes one job at a time from hestia-server. Each job gets a new browser and a new agent session.
- `src/browserGate.js` stands between the agent and the browser. It stops the agent during the member's turn. It hides the
  member's login, and the cookies and codes that keep them signed in. It refuses the agent's press on a final button, such as "Pay".
- `src/watchView.js` shows the page to the member's phone, small, while the agent works. The member cannot touch it.
- `src/memberTurn.js` asks the member. In the chat they give a login, a code or an approval (`src/asks.js`). For the rest the
  page moves to their phone (`src/realPage.js`), and its cookies come back.
- `src/sessions.js` puts back what the phone kept for the sites of a job, and gives it to the phone again. This computer
  keeps nothing between jobs. Only the phone and the runner have the keys (`packages/live`).
- `src/pageReader.js` reads several pages at once, for a job that only looks things up. Such a job starts with no approval,
  so it refuses each sign-in and each final button, and it asks the member for nothing.
- `src/agentTools.js` gives the agent its tools to ask the member, and `report_result`.

`npm test` runs all of it with Chrome on this computer and a false energy company. `npm run build` writes one file,
`dist/hestia-runner.mjs`, which needs only Node 22.

## Limits

- The final button is found by its words (`src/pressGuard.js`). A site with unusual words can pass. The agent's own rules
  (`vm/AGENTS.md`) are the second guard.
- The agent works in a browser that is signed in. The gate hides cookies and long codes, but an agent that runs its own
  script in a page could still change a code into another form and read it.
- Some sites tie a passed robot check to one connection or one browser. There it does not count on this computer, and
  after two tries the job ends with a link.
- A job has one tab. When a site opens a second one, the agent must close it before the member's turn.

- A look-up also refuses a harmless "Submit", such as the one of a postcode form. Its words are the same as those of a booking.

## On the household's computer

`vm/` holds the service, the browser's network, the agent's rules and an example of the settings, for `~/.hestia-runner`.
`hestia-runner pair` shows the code for a phone.

1. Copy `dist/hestia-runner.mjs` and `vm/` into `~/.hestia-runner`. Put Node 22 or later in `~/.hestia-runner/node`.
2. Write `config.json` from the example, and the browser's token in `browser.token`. Only the owner may read them.
3. Copy `AGENTS.md` into the workspace of the OpenClaw agent `runner`.
4. In `openclaw.json`: the browser profile goes to the gate, not to the browser. The MCP server `hestia-runner` goes to the
   tools' address. Only the agent `runner` may use the browser and `hestia-runner__*`; `main` must deny both.
5. Start `hestia-runner.service` as a user service, with `loginctl enable-linger`.
