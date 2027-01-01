/**
 * Sits between the agent and its browser, on the browser's control connection (CDP).
 * It holds the agent's commands while the member has the page. Afterwards it removes what the member typed in secret
 * from everything that the browser says, and what keeps the member signed in. It also refuses the agent's presses on final buttons, such as "Pay".
 */
import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { BrowserConnection } from './browserConnection.js';
import { describePress, isFinal, isForMemberOnly, isPress, isSignIn, pressedPoint, showRefusal } from './pressGuard.js';
import { describeFocus } from './focusedField.js';
import { filledIn, leftForMember, notPressed, pressed } from './steps.js';
import { canHide, secretPattern, tokensIn, withoutSecrets } from './secretFilter.js';

/**
 * The agent's client answers new frames and tabs with these. They read nothing and press nothing,
 * and without them a new frame, such as a card form, stays stopped.
 */
const ALLOWED_WHILE_HELD = /^(Runtime\.runIfWaitingForDebugger|Target\.setAutoAttach|Page\.setLifecycleEventsEnabled|Browser\.getVersion|\w+\.enable)$/;
/**
 * The agent's client stops each new page until it checked the address. Held, the member's press would open nothing.
 * It may let the request go or refuse it, but not change it.
 */
const isAnswerToRequest = ({ method, params }) =>
  method === 'Fetch.failRequest' || (method === 'Fetch.continueRequest' && Object.keys(params).join() === 'requestId');
/** The cookies keep the member signed in. The agent uses them in the browser, and never needs to read them. */
const READS_COOKIES = /^(Network\.get(All)?Cookies|Storage\.getCookies)$/;
const canPassWhileHeld = (message) => ALLOWED_WHILE_HELD.test(message.method) || isAnswerToRequest(message);
/** An agent can type a word in many key presses. This long after the last one, the field counts as filled in. */
const TYPING_ENDS_MS = 300;
/**
 * agentToken: what the agent's client must send, as a password. browserToken: what the browser itself wants.
 * The agent never learns the browser's own address. onStep gets the words for each thing that the agent does.
 */
export async function startBrowserGate({ browserUrl, port = 0, host = '127.0.0.1', agentToken, browserToken, onStep = () => {} }) {
  /** The agent's client opens a second connection when it checks the browser. The same rules hold for all of them. */
  const agents = new Set();
  const rules = { holding: false, lookUp: false, hidden: [], tokens: new Set(), onStep };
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
      res.writeHead(upstream.status, { 'content-type': 'application/json' }).end(withoutSecrets(JSON.parse(text), rules.hidden, rules.tokens));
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
  /** One for all commands, also when several ask for it at the same time. */
  const ownConnection = () => (own ??= openOwn());
  async function openOwn() {
    const forget = () => { own = null; };
    try {
      const { webSocketDebuggerUrl } = await (await fetch(new URL('/json/version', browserUrl), { headers: browserHeaders })).json();
      const socket = connect(new URL(webSocketDebuggerUrl).pathname);
      socket.once('close', forget);
      const connection = new BrowserConnection(socket);
      await connection.opened;
      return connection;
    } catch (error) {
      forget();
      throw error;
    }
  }

  /** Each has { targetId, url, title }. */
  async function openPages() {
    const { targetInfos } = await (await ownConnection()).send(undefined, 'Target.getTargets');
    return targetInfos.filter(({ type, url }) => type === 'page' && /^https?:/.test(url));
  }
  const attach = async (targetId) => (await ownConnection()).attach(targetId);

  return {
    url: `http://${host}:${server.address().port}`,
    /** The one page that the agent has open, or null. With more, the gate cannot know which one the member needs. */
    async openPage() {
      const pages = await openPages();
      return pages.length === 1 ? attach(pages[0].targetId) : null;
    },
    openPages,
    attach,
    /** The runner's own command to the browser. */
    send: async (method, params) => (await ownConnection()).send(undefined, method, params),
    isHeld: () => rules.holding,
    /** From now on, what the agent sends waits. */
    hold() { rules.holding = true; },
    release() {
      rules.holding = false;
      for (const agent of agents) agent.sendHeld();
    },
    /** For a job that no member approved: it signs in nowhere, and nobody can approve a final button. */
    onlyLookUp() { rules.lookUp = true; },
    /** Removes this text from everything that the agent receives, for the rest of the job. */
    hide(text) { if (canHide(text)) rules.hidden.push(secretPattern(text)); },
    /** The same for the long codes in these texts. */
    hideTokens(texts) { for (const token of texts.flatMap(tokensIn)) rules.tokens.add(token); },
    close: () => {
      for (const agent of agents) agent.end();
      void own?.then((connection) => connection.end(), () => {});
      server.closeAllConnections();
      return new Promise((done) => server.close(done));
    },
  };
}

const isKeyTyped = ({ method, params }) =>
  method === 'Input.dispatchKeyEvent' && params.type !== 'keyUp' && !!params.text && params.key !== 'Enter';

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
  #typing = null;

  constructor(client, browserSocket, rules, onEnd) {
    this.#client = client;
    this.#rules = rules;
    this.#browser = new BrowserConnection(browserSocket, (message) => client.send(withoutSecrets(message, rules.hidden, rules.tokens)));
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
    const mustWait = !this.#browser.isOpen || this.#checkingPress || (this.#rules.holding && !canPassWhileHeld(message));
    if (READS_COOKIES.test(message.method)) this.#client.send(JSON.stringify({ id: message.id, sessionId: message.sessionId, result: { cookies: [] } }));
    else if (mustWait) this.#held.push(text);
    else if (isPress(message)) void this.#press(message, text);
    else {
      this.#browser.pass(text);
      // The question follows the text on the same connection, so the field still has the focus.
      if (message.method === 'Input.insertText') void this.#tellFilledIn(message.sessionId);
      if (isKeyTyped(message)) this.#tellWhenTypingEnds(message.sessionId);
    }
  }

  #tellWhenTypingEnds(sessionId) {
    clearTimeout(this.#typing);
    this.#typing = setTimeout(() => { if (!this.#rules.holding) void this.#tellFilledIn(sessionId); }, TYPING_ENDS_MS);
  }

  async #tellFilledIn(sessionId) {
    const field = await this.#browser.run(sessionId, describeFocus).catch(() => null);
    if (field) this.#rules.onStep(filledIn(field.label));
  }

  /** Looks at what the agent presses first. The agent's later commands wait, so that they keep their order. */
  async #press(message, text) {
    this.#checkingPress = true;
    const { sessionId } = message;
    const answer = (outcome) => this.#client.send(JSON.stringify({ id: message.id, sessionId, ...outcome }));
    try {
      const target = await this.#browser.run(sessionId, describePress, pressedPoint(message));
      const { lookUp } = this.#rules;
      if (isFinal(target) || (lookUp && isSignIn(target))) {
        // The agent's client repeats a press that gives an error, and the agent never sees the reason. The page tells it.
        const tool = target.label && !isForMemberOnly(target.label) ? 'ask_approval' : 'ask_member';
        await this.#browser.run(sessionId, showRefusal, target.label || 'this payment form',
          lookUp ? 'This job only looks things up. Read another page, or report what you found.' : `Only the member can decide that. Call ${tool}.`);
        this.#rules.onStep((lookUp ? notPressed : leftForMember)(target.label));
        answer({ result: {} });
      } else {
        this.#browser.pass(text);
        if (target.label) this.#rules.onStep(pressed(target.label));
      }
    } catch {
      answer({ error: { code: -32000, message: 'The page changed before the press' } });
    }
    this.#checkingPress = false;
    this.sendHeld();
  }
}
