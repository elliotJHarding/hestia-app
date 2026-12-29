/**
 * Sits between the agent and its browser, on the browser's control connection (CDP).
 * It holds the agent's commands while the member has the page. Afterwards it removes what the member typed in secret
 * from everything that the browser says. It also refuses the agent's presses on final buttons, such as "Pay".
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { BrowserConnection } from './browserConnection.js';
import { describePress, isFinal, isPress, pressedPoint, showRefusal } from './pressGuard.js';
import { canHide, secretPattern, withoutSecrets } from './secretFilter.js';

/**
 * The agent's client answers new frames and tabs with these. They read nothing and press nothing,
 * and without them a new frame, such as a card form, stays stopped.
 */
const ALLOWED_WHILE_HELD = /^(Runtime\.runIfWaitingForDebugger|Target\.setAutoAttach|Page\.setLifecycleEventsEnabled|Browser\.getVersion|\w+\.enable)$/;
/**
 * agentToken: what the agent's client must send, as a password. browserToken: what the browser itself wants.
 * The agent never learns the browser's own address.
 */
export async function startBrowserGate({ browserUrl, port = 0, host = '127.0.0.1', agentToken, browserToken }) {
  /** The agent's client opens a second connection when it checks the browser. The same rules hold for all of them. */
  const agents = new Set();
  const rules = { holding: false, hidden: [] };
  const browserHeaders = browserToken ? { authorization: basic(browserToken) } : {};
  const isAgent = (req) => !agentToken || [basic(agentToken), `Bearer ${agentToken}`].some((good) => sameText(req.headers.authorization ?? '', good));
  const connect = (path) => new WebSocket(new URL(path, browserUrl.replace('http', 'ws')), { headers: browserHeaders });

  const server = createServer(async (req, res) => {
    if (!isAgent(req)) return res.writeHead(401).end();
    // The list of pages shows addresses, and its other paths open and close pages.
    if (rules.holding && !req.url.startsWith('/json/version')) return res.writeHead(503).end();
    try {
      const upstream = await fetch(new URL(req.url, browserUrl), { headers: browserHeaders });
      const text = (await upstream.text()).replaceAll(/ws:\/\/[^/"]+/g, `ws://${req.headers.host}`);
      res.writeHead(upstream.status, { 'content-type': 'application/json' }).end(withoutSecrets(JSON.parse(text), rules.hidden));
    } catch {
      res.writeHead(502).end();
    }
  });
  new WebSocketServer({ server, verifyClient: ({ req }) => isAgent(req) }).on('connection', (client, req) => {
    const agent = new AgentConnection(client, connect(req.url), rules, () => agents.delete(agent));
    agents.add(agent);
  });
  await new Promise((ready) => server.listen(port, host, ready));

  let own = null;
  async function ownConnection() {
    if (!own?.isOpen) {
      const { webSocketDebuggerUrl } = await (await fetch(new URL('/json/version', browserUrl), { headers: browserHeaders })).json();
      own = new BrowserConnection(connect(new URL(webSocketDebuggerUrl).pathname));
      await own.opened;
    }
    return own;
  }

  return {
    url: `http://${host}:${server.address().port}`,
    /** The one page that the agent has open, or null. With more, the gate cannot know which one the member needs. */
    async openPage() {
      const connection = await ownConnection();
      const { targetInfos } = await connection.send(undefined, 'Target.getTargets');
      const pages = targetInfos.filter(({ type, url }) => type === 'page' && url !== 'about:blank');
      return pages.length === 1 ? connection.attach(pages[0].targetId) : null;
    },
    /** From now on, what the agent sends waits. */
    hold() { rules.holding = true; },
    release() {
      rules.holding = false;
      for (const agent of agents) agent.sendHeld();
    },
    /** Removes this text from everything that the agent receives, for the rest of the job. */
    hide(text) { if (canHide(text)) rules.hidden.push(secretPattern(text)); },
    close: () => {
      for (const agent of agents) agent.end();
      own?.end();
      server.closeAllConnections();
      return new Promise((done) => server.close(done));
    },
  };
}

const basic = (token) => `Basic ${Buffer.from(`openclaw:${token}`).toString('base64')}`;

function sameText(a, b) {
  const [left, right] = [a, b].map((text) => createHash('sha256').update(text).digest());
  return timingSafeEqual(left, right);
}

/** One connection of the agent's client, passed on to the browser under the gate's rules. */
class AgentConnection {
  #client;
  #browser;
  #rules;
  #held = [];
  #checkingPress = false;

  constructor(client, browserSocket, rules, onEnd) {
    this.#client = client;
    this.#rules = rules;
    this.#browser = new BrowserConnection(browserSocket, (message) => client.send(withoutSecrets(message, rules.hidden)));
    this.#browser.opened.then(() => this.sendHeld(), () => {});
    client.on('message', (data) => this.#fromAgent(data.toString()));
    for (const side of [client, browserSocket]) {
      side.on('error', () => this.end());
      side.on('close', () => { this.end(); onEnd(); });
    }
  }

  sendHeld() {
    for (const text of this.#held.splice(0)) this.#fromAgent(text);
  }

  end() {
    this.#client.close();
    this.#browser.end();
  }

  #fromAgent(text) {
    const message = JSON.parse(text);
    const mustWait = !this.#browser.isOpen || this.#checkingPress || (this.#rules.holding && !ALLOWED_WHILE_HELD.test(message.method));
    if (mustWait) this.#held.push(text);
    else if (isPress(message)) void this.#press(message, text);
    else this.#browser.pass(text);
  }

  /** Looks at what the agent presses first. The agent's later commands wait, so that they keep their order. */
  async #press(message, text) {
    this.#checkingPress = true;
    const { sessionId } = message;
    const answer = (outcome) => this.#client.send(JSON.stringify({ id: message.id, sessionId, ...outcome }));
    try {
      const target = await this.#browser.run(sessionId, describePress, pressedPoint(message));
      if (isFinal(target)) {
        // The agent's client repeats a press that gives an error, and the agent never sees the reason. The page tells it.
        await this.#browser.run(sessionId, showRefusal, target.label || 'this payment form');
        answer({ result: {} });
      } else this.#browser.pass(text);
    } catch {
      answer({ error: { code: -32000, message: 'The page changed before the press' } });
    }
    this.#checkingPress = false;
    this.sendHeld();
  }
}
